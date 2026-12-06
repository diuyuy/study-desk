import {
  folders,
  notes,
  wordReviewLogs,
  wordReviewStates,
  words,
} from "@/db/schemas/schemas";
import {
  type GetReviewListQueryDto,
  type GetReviewWordListQueryDto,
  REVIEW_LIST_MAX,
} from "@/shared/schemas/reviews";
import type { DBType } from "@/types/db-type";
import {
  and,
  asc,
  desc,
  eq,
  getColumns,
  gte,
  inArray,
  isNull,
  lt,
  sql,
} from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

type Transaction = Parameters<Parameters<DBType["transaction"]>[0]>[0];

type ReviewColumns = {
  inBasket: PgColumn;
  createdAt: PgColumn;
  lastReviewedAt: PgColumn;
};

function reviewFilter(columns: ReviewColumns, query: GetReviewListQueryDto) {
  if (query.source === "oldest") return undefined;
  if (query.source === "basket") return eq(columns.inBasket, true);

  switch (query.preset) {
    case "week":
      return gte(
        columns.createdAt,
        sql`date_trunc('week', now() at time zone ${query.timezone}) at time zone ${query.timezone}`,
      );
    case "never":
      return isNull(columns.lastReviewedAt);
    case "month":
      return lt(columns.lastReviewedAt, sql`now() - interval '1 month'`);
  }
}

function reviewOrder(table: {
  lastReviewedAt: PgColumn;
  createdAt: PgColumn;
  id: PgColumn;
}) {
  return [
    sql`${table.lastReviewedAt} asc nulls first`,
    asc(table.createdAt),
    asc(table.id),
  ];
}

/**
 * 경과 일수 / 권장 간격. 1 이상이면 복습 시기가 지난 것이다.
 * 복습 이력이 없는 새 단어는 "딱 복습할 때"인 1 로 취급한다.
 */
const wordPriority = sql<number>`coalesce(
  extract(epoch from (now() - ${wordReviewStates.lastReviewedAt})) / 86400
    / greatest(${wordReviewStates.intervalDays}, 1),
  1
)`.mapWith(Number);

export function selectReviewNotes(
  db: DBType,
  userId: string,
  query: GetReviewListQueryDto,
) {
  const reviewNotes = db.$with("review_notes").as(
    db
      .select({
        id: notes.id,
        folderId: notes.folderId,
        title: notes.title,
        inBasket: notes.inBasket,
        createdAt: notes.createdAt,
        lastReviewedAt: notes.lastReviewedAt,
      })
      .from(notes)
      .where(and(eq(notes.userId, userId), reviewFilter(notes, query)))
      .orderBy(...reviewOrder(notes))
      .limit(query.source === "oldest" ? query.limit : REVIEW_LIST_MAX),
  );

  return db
    .with(reviewNotes)
    .select({
      id: reviewNotes.id,
      title: reviewNotes.title,
      inBasket: reviewNotes.inBasket,
      createdAt: reviewNotes.createdAt,
      lastReviewedAt: reviewNotes.lastReviewedAt,
      folderPath: sql<string[]>`array(
        with recursive ancestors (parent_folder_id, name, depth, visited) as (
          select ${folders.parentFolderId}, ${folders.name}, 1, array[${folders.id}]
          from ${folders}
          where ${folders.id} = ${reviewNotes.folderId} and ${folders.userId} = ${userId}
          union all
          select ${folders.parentFolderId}, ${folders.name}, ancestors.depth + 1,
            ancestors.visited || ${folders.id}
          from ${folders}
          join ancestors on ${folders.id} = ancestors.parent_folder_id
          where ${folders.userId} = ${userId} and not (${folders.id} = any(ancestors.visited))
        )
        select name from ancestors order by depth desc
      )`,
    })
    .from(reviewNotes)
    .orderBy(...reviewOrder(reviewNotes));
}

export function selectReviewWords(
  db: DBType,
  userId: string,
  query: GetReviewWordListQueryDto,
) {
  const lastReviewedAt = wordReviewStates.lastReviewedAt;
  const baseQuery = db
    .select({
      id: words.id,
      term: words.term,
      meaning: words.meaning,
      inBasket: words.inBasket,
      createdAt: words.createdAt,
      lastReviewedAt,
      easeFactor: sql<number>`coalesce(${wordReviewStates.easeFactor}, 2.5)`.mapWith(
        Number,
      ),
      intervalDays: sql<number>`coalesce(${wordReviewStates.intervalDays}, 0)`.mapWith(
        Number,
      ),
      priority: wordPriority,
    })
    .from(words)
    .leftJoin(wordReviewStates, eq(wordReviewStates.wordId, words.id));

  if (query.source === "recommended") {
    return baseQuery
      .where(eq(words.userId, userId))
      .orderBy(
        desc(wordPriority),
        // 우선순위가 같으면 어려운(EF 가 낮은) 단어부터.
        sql`${wordReviewStates.easeFactor} asc nulls last`,
        asc(words.createdAt),
        asc(words.id),
      )
      .limit(query.limit);
  }

  return baseQuery
    .where(
      and(
        eq(words.userId, userId),
        reviewFilter(
          { inBasket: words.inBasket, createdAt: words.createdAt, lastReviewedAt },
          query,
        ),
      ),
    )
    .orderBy(
      ...reviewOrder({ lastReviewedAt, createdAt: words.createdAt, id: words.id }),
    )
    .limit(query.source === "oldest" ? query.limit : REVIEW_LIST_MAX);
}

export function selectReviewWordCards(
  db: DBType,
  userId: string,
  ids: string[],
) {
  return db
    .select({
      ...getColumns(words),
      lastReviewedAt: wordReviewStates.lastReviewedAt,
      easeFactor: wordReviewStates.easeFactor,
      intervalDays: wordReviewStates.intervalDays,
      repetitions: wordReviewStates.repetitions,
    })
    .from(words)
    .leftJoin(wordReviewStates, eq(wordReviewStates.wordId, words.id))
    .where(and(eq(words.userId, userId), inArray(words.id, ids)));
}

export async function updateNoteLastReviewedAt(
  db: DBType,
  userId: string,
  id: string,
) {
  const [item] = await db
    .update(notes)
    .set({
      lastReviewedAt: sql`clock_timestamp()`,
      updatedAt: sql`${notes.updatedAt}`,
    })
    .where(and(eq(notes.userId, userId), eq(notes.id, id)))
    .returning({ id: notes.id, lastReviewedAt: notes.lastReviewedAt });

  return item ?? null;
}

/**
 * 단어 행을 잠그고 현재 복습 상태를 조회한다.
 * 상태 행은 첫 복습 때 만들어지므로, 항상 존재하는 단어 행을 잠가 동시 요청을 직렬화한다.
 */
export async function selectWordReviewStateForUpdate(
  tx: Transaction,
  userId: string,
  wordId: string,
) {
  const [row] = await tx
    .select({
      id: words.id,
      state: wordReviewStates,
    })
    .from(words)
    .leftJoin(wordReviewStates, eq(wordReviewStates.wordId, words.id))
    .where(and(eq(words.userId, userId), eq(words.id, wordId)))
    .for("update", { of: words });

  return row ?? null;
}

export async function upsertWordReviewState(
  tx: Transaction,
  values: typeof wordReviewStates.$inferInsert,
) {
  const [state] = await tx
    .insert(wordReviewStates)
    .values(values)
    .onConflictDoUpdate({
      target: wordReviewStates.wordId,
      set: {
        easeFactor: values.easeFactor,
        intervalDays: values.intervalDays,
        repetitions: values.repetitions,
        lapses: values.lapses,
        reviewCount: values.reviewCount,
        lastGrade: values.lastGrade,
        lastReviewedAt: values.lastReviewedAt,
      },
    })
    .returning();

  return state;
}

export function insertWordReviewLog(
  tx: Transaction,
  values: typeof wordReviewLogs.$inferInsert,
) {
  return tx.insert(wordReviewLogs).values(values);
}
