import { RESPONSE_STATUS } from "@/constants/response-status";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import { mapWord } from "@/server/features/words/services/word.service";
import type {
  GetReviewListQueryDto,
  GetReviewNotesResponseDto,
  GetReviewWordCardsQueryDto,
  GetReviewWordCardsResponseDto,
  GetReviewWordsResponseDto,
  PostReviewNoteCompleteResponseDto,
} from "@/shared/schemas/reviews";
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
  query: GetReviewListQueryDto,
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
    return word ? [mapWord(word)] : [];
  });

  return { items };
}

export async function completeReview(
  db: DBType,
  userId: string,
  target: "note" | "word",
  id: string,
): Promise<PostReviewNoteCompleteResponseDto["data"]> {
  const item = await reviewRepository.updateLastReviewedAt(
    db,
    target,
    userId,
    id,
  );

  if (!item?.lastReviewedAt) {
    throw new CommonHttpException(
      target === "note"
        ? RESPONSE_STATUS.NOTE_NOT_FOUND
        : RESPONSE_STATUS.WORD_NOT_FOUND,
    );
  }

  return { id: item.id, lastReviewedAt: item.lastReviewedAt.toISOString() };
}
