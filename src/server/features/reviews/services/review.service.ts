import { RESPONSE_STATUS } from "@/constants/response-status";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import { mapWord } from "@/server/features/words/services/word.service";
import type {
  GetReviewListQueryDto,
  GetReviewNotesResponseDto,
  GetReviewWordCardsQueryDto,
  GetReviewWordCardsResponseDto,
  GetReviewWordListQueryDto,
  GetReviewWordsResponseDto,
  PostReviewNoteCompleteResponseDto,
  PostReviewWordCompleteRequestDto,
  PostReviewWordCompleteResponseDto,
} from "@/shared/schemas/reviews";
import {
  calculateSm2,
  getElapsedDays,
  INITIAL_SM2_STATE,
} from "@/shared/utils/sm2";
import type { DBType } from "@/types/db-type";
import * as reviewRepository from "../repositories/review.repository";

function mapReviewListItem<T>(
  row: T & {
    createdAt: Date;
    lastReviewedAt: Date | null;
  },
) {
  const { createdAt, lastReviewedAt, ...item } = row;

  return {
    ...item,
    createdAt: createdAt.toISOString(),
    lastReviewedAt: lastReviewedAt?.toISOString() ?? null,
  };
}

export async function getReviewNotes(
  db: DBType,
  userId: string,
  query: GetReviewListQueryDto,
): Promise<GetReviewNotesResponseDto["data"]> {
  const notes = await reviewRepository.selectReviewNotes(db, userId, query);

  return { items: notes.map(mapReviewListItem) };
}

export async function getReviewWords(
  db: DBType,
  userId: string,
  query: GetReviewWordListQueryDto,
): Promise<GetReviewWordsResponseDto["data"]> {
  const words = await reviewRepository.selectReviewWords(db, userId, query);

  return { items: words.map(mapReviewListItem) };
}

export async function getReviewWordCards(
  db: DBType,
  userId: string,
  query: GetReviewWordCardsQueryDto,
): Promise<GetReviewWordCardsResponseDto["data"]> {
  const ids = [...new Set(query.ids.map((id) => id.toLowerCase()))];
  const words = await reviewRepository.selectReviewWordCards(db, userId, ids);
  const wordsById = new Map(words.map((word) => [word.id, word]));
  const items = ids.flatMap((id) => {
    const word = wordsById.get(id);
    if (!word) return [];

    const { easeFactor, intervalDays, repetitions } = word;
    return [
      {
        ...mapWord(word),
        reviewState:
          easeFactor === null || intervalDays === null || repetitions === null
            ? null
            : { easeFactor, intervalDays, repetitions },
      },
    ];
  });

  return { items };
}

export async function completeNoteReview(
  db: DBType,
  userId: string,
  id: string,
): Promise<PostReviewNoteCompleteResponseDto["data"]> {
  const item = await reviewRepository.updateNoteLastReviewedAt(db, userId, id);

  if (!item?.lastReviewedAt) {
    throw new CommonHttpException(RESPONSE_STATUS.NOTE_NOT_FOUND);
  }

  return { id: item.id, lastReviewedAt: item.lastReviewedAt.toISOString() };
}

export async function completeWordReview(
  db: DBType,
  userId: string,
  id: string,
  { grade }: PostReviewWordCompleteRequestDto,
): Promise<PostReviewWordCompleteResponseDto["data"]> {
  return db.transaction(async (tx) => {
    const row = await reviewRepository.selectWordReviewStateForUpdate(
      tx,
      userId,
      id,
    );

    if (!row) {
      throw new CommonHttpException(RESPONSE_STATUS.WORD_NOT_FOUND);
    }

    const now = new Date();
    const prev = row.state ?? INITIAL_SM2_STATE;
    const elapsedDays = getElapsedDays(row.state?.lastReviewedAt ?? null, now);
    const next = calculateSm2(prev, grade, elapsedDays);

    const state = await reviewRepository.upsertWordReviewState(tx, {
      wordId: id,
      userId,
      easeFactor: next.easeFactor,
      intervalDays: next.intervalDays,
      repetitions: next.repetitions,
      lapses: (row.state?.lapses ?? 0) + (next.lapsed ? 1 : 0),
      reviewCount: (row.state?.reviewCount ?? 0) + 1,
      lastGrade: grade,
      lastReviewedAt: now,
    });

    await reviewRepository.insertWordReviewLog(tx, {
      wordId: id,
      userId,
      grade,
      easeFactorBefore: prev.easeFactor,
      easeFactorAfter: next.easeFactor,
      intervalDaysBefore: prev.intervalDays,
      intervalDaysAfter: next.intervalDays,
      elapsedDays,
      reviewedAt: now,
    });

    return {
      id,
      grade,
      lastReviewedAt: now.toISOString(),
      easeFactor: state.easeFactor,
      intervalDays: state.intervalDays,
      repetitions: state.repetitions,
      lapses: state.lapses,
      reviewCount: state.reviewCount,
    };
  });
}
