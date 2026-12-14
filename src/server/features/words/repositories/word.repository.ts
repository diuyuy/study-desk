import { wordReviewStates, words } from "@/db/schemas/schemas";
import { recommendedWordOrder } from "@/server/features/reviews/repositories/word-review-order";
import type { DBType } from "@/types/db-type";
import {
  and,
  arrayOverlaps,
  asc,
  count,
  countDistinct,
  desc,
  eq,
  getColumns,
  ilike,
  inArray,
  isNotNull,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import type {
  BulkDeleteWordsRequestDto,
  BulkUpdateWordBasketRequestDto,
  CreateWordRequestDto,
  GetWordsQueryDto,
  UpdateWordBasketRequestDto,
  UpdateWordRequestDto,
} from "@/shared/schemas/words";

const wordOrder = {
  recent: [desc(words.createdAt)],
  updated: [desc(words.updatedAt)],
  alpha: [asc(words.term)],
  recommended: recommendedWordOrder,
  review: [sql`${wordReviewStates.lastReviewedAt} asc nulls first`],
} satisfies Record<GetWordsQueryDto["sort"], SQL[]>;

/** 복습 상태는 별도 테이블에 있으므로, 단어와 함께 마지막 복습 시각을 조회한다. */
const wordWithReview = {
  ...getColumns(words),
  lastReviewedAt: wordReviewStates.lastReviewedAt,
};

/** UPDATE ... RETURNING 에서 JOIN 대신 쓰는 마지막 복습 시각 서브쿼리. */
const lastReviewedAtSubquery = sql<Date | null>`(
  select ${wordReviewStates.lastReviewedAt} from ${wordReviewStates}
  where ${wordReviewStates.wordId} = ${words.id}
)`.mapWith(wordReviewStates.lastReviewedAt);

export async function selectWords(
  db: DBType,
  userId: string,
  { q, tag, sort, page, limit }: GetWordsQueryDto,
) {
  const owner = eq(words.userId, userId);
  const pattern = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : undefined;
  const search = pattern
    ? or(ilike(words.term, pattern), ilike(words.meaning, pattern))
    : undefined;
  const tags = tag?.length ? arrayOverlaps(words.tags, tag) : undefined;
  const matched = and(search, tags);

  // Both counts come from one statement, so they always share a snapshot.
  const [[{ totalCount, matchedCount }], items] = await Promise.all([
    db
      .select({
        totalCount: count(),
        matchedCount: matched
          ? sql<number>`count(*) filter (where ${matched})`.mapWith(Number)
          : count(),
      })
      .from(words)
      .where(owner),
    db
      .select(wordWithReview)
      .from(words)
      .leftJoin(wordReviewStates, eq(wordReviewStates.wordId, words.id))
      .where(and(owner, matched))
      .orderBy(...wordOrder[sort], asc(words.id))
      .limit(limit)
      .offset((page - 1) * limit),
  ]);

  return {
    totalCount,
    matchedCount,
    items,
    pageInfo: { page, limit, totalPages: Math.ceil(matchedCount / limit) },
  };
}

export function selectWordTags(db: DBType, userId: string) {
  const name = sql<string>`word_tag.name`;

  return db
    .select({ name, wordCount: countDistinct(words.id) })
    .from(words)
    .crossJoin(sql`unnest(${words.tags}) as word_tag(name)`)
    .where(and(eq(words.userId, userId), isNotNull(name)))
    .groupBy(name);
}

export async function insertWord(
  db: DBType,
  userId: string,
  dto: CreateWordRequestDto,
) {
  const [word] = await db
    .insert(words)
    .values({ ...dto, userId })
    .returning();

  return word ?? null;
}

export async function updateWord(
  db: DBType,
  userId: string,
  id: string,
  dto: UpdateWordRequestDto,
) {
  const [word] = await db
    .update(words)
    .set(dto)
    .where(and(eq(words.id, id), eq(words.userId, userId)))
    .returning({
      ...getColumns(words),
      lastReviewedAt: lastReviewedAtSubquery,
    });

  return word ?? null;
}

export async function updateWordBasket(
  db: DBType,
  userId: string,
  id: string,
  { inBasket }: UpdateWordBasketRequestDto,
) {
  const [word] = await db
    .update(words)
    // Keep the previous timestamp instead of applying Drizzle's $onUpdate.
    .set({ inBasket, updatedAt: sql`${words.updatedAt}` })
    .where(and(eq(words.id, id), eq(words.userId, userId)))
    .returning({ id: words.id, inBasket: words.inBasket });

  return word ?? null;
}

export async function deleteWord(db: DBType, userId: string, id: string) {
  const [word] = await db
    .delete(words)
    .where(and(eq(words.id, id), eq(words.userId, userId)))
    .returning({ id: words.id });

  return word ?? null;
}

export function updateWordsBasket(
  db: DBType,
  userId: string,
  { ids, inBasket }: BulkUpdateWordBasketRequestDto,
) {
  return (
    db
      .update(words)
      // Keep the previous timestamp instead of applying Drizzle's $onUpdate.
      .set({ inBasket, updatedAt: sql`${words.updatedAt}` })
      .where(and(eq(words.userId, userId), inArray(words.id, ids)))
      .returning({ id: words.id })
  );
}

export function deleteWords(
  db: DBType,
  userId: string,
  { ids }: BulkDeleteWordsRequestDto,
) {
  return db
    .delete(words)
    .where(and(eq(words.userId, userId), inArray(words.id, ids)))
    .returning({ id: words.id });
}
