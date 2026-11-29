import { RESPONSE_STATUS } from "@/constants/response-status";
import type { words } from "@/db/schemas/schemas";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import type { DBType } from "@/types/db-type";
import * as wordRepository from "../repositories/word.repository";
import type {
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
}: typeof words.$inferSelect): WordDto {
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

  return mapWord(word);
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
