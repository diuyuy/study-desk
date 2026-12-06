import { RESPONSE_STATUS } from "@/constants/response-status";
import type { words } from "@/db/schemas/schemas";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import type { DBType } from "@/types/db-type";
import * as wordRepository from "../repositories/word.repository";
import type {
  BulkDeleteWordsRequestDto,
  BulkDeleteWordsResponseDto,
  BulkUpdateWordBasketRequestDto,
  BulkUpdateWordBasketResponseDto,
  CreateWordRequestDto,
  DeleteWordResponseDto,
  GetWordTagsResponseDto,
  GetWordsQueryDto,
  GetWordsResponseDto,
  UpdateWordBasketRequestDto,
  UpdateWordBasketResponseDto,
  UpdateWordRequestDto,
  WordDto,
} from "@/shared/schemas/words";

export function mapWord({
  id,
  term,
  pronunciation,
  meaning,
  note,
  tags,
  inBasket,
  createdAt,
  updatedAt,
  lastReviewedAt,
}: typeof words.$inferSelect & { lastReviewedAt: Date | null }): WordDto {
  return {
    id,
    term,
    pronunciation,
    meaning,
    note,
    tags: tags ?? [],
    inBasket,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    lastReviewedAt: lastReviewedAt?.toISOString() ?? null,
  };
}

function requireWord<T>(word: T | null): T {
  if (!word) {
    throw new CommonHttpException(RESPONSE_STATUS.WORD_NOT_FOUND);
  }

  return word;
}

export async function getWords(
  db: DBType,
  userId: string,
  query: GetWordsQueryDto,
): Promise<GetWordsResponseDto["data"]> {
  const { items, ...list } = await wordRepository.selectWords(
    db,
    userId,
    query,
  );

  return { ...list, items: items.map(mapWord) };
}

export async function getWordTags(
  db: DBType,
  userId: string,
): Promise<GetWordTagsResponseDto["data"]> {
  const items = await wordRepository.selectWordTags(db, userId);
  items.sort(
    (a, b) => b.wordCount - a.wordCount || a.name.localeCompare(b.name, "ko"),
  );

  return { items };
}

export async function createWord(
  db: DBType,
  userId: string,
  dto: CreateWordRequestDto,
): Promise<WordDto> {
  const word = await wordRepository.insertWord(db, userId, dto);

  if (!word) {
    throw new CommonHttpException(RESPONSE_STATUS.INTERNAL_SERVER_ERROR);
  }

  // 새로 만든 단어는 복습 이력이 없다.
  return mapWord({ ...word, lastReviewedAt: null });
}

export async function updateWord(
  db: DBType,
  userId: string,
  id: string,
  dto: UpdateWordRequestDto,
): Promise<WordDto> {
  const word = await wordRepository.updateWord(db, userId, id, dto);

  return mapWord(requireWord(word));
}

export async function updateWordBasket(
  db: DBType,
  userId: string,
  id: string,
  dto: UpdateWordBasketRequestDto,
): Promise<UpdateWordBasketResponseDto["data"]> {
  const word = await wordRepository.updateWordBasket(db, userId, id, dto);

  return requireWord(word);
}

export async function deleteWord(
  db: DBType,
  userId: string,
  id: string,
): Promise<DeleteWordResponseDto["data"]> {
  const word = await wordRepository.deleteWord(db, userId, id);

  return requireWord(word);
}

/** 본인 소유가 아니거나 없는 ID 는 무시하고, 실제로 변경된 ID 만 돌려준다. */
export async function updateWordsBasket(
  db: DBType,
  userId: string,
  dto: BulkUpdateWordBasketRequestDto,
): Promise<BulkUpdateWordBasketResponseDto["data"]> {
  const updated = await wordRepository.updateWordsBasket(db, userId, dto);

  return { ids: updated.map(({ id }) => id), inBasket: dto.inBasket };
}

/** 본인 소유가 아니거나 없는 ID 는 무시하고, 실제로 삭제된 ID 만 돌려준다. */
export async function deleteWords(
  db: DBType,
  userId: string,
  dto: BulkDeleteWordsRequestDto,
): Promise<BulkDeleteWordsResponseDto["data"]> {
  const deleted = await wordRepository.deleteWords(db, userId, dto);

  return { ids: deleted.map(({ id }) => id) };
}
