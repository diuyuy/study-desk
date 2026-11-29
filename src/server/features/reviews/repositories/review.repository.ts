import { folders, notes, words } from "@/db/schemas/schemas";
import {
  type GetReviewListQueryDto,
  REVIEW_LIST_MAX,
} from "@/shared/schemas/reviews";
import type { DBType } from "@/types/db-type";
import { and, asc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

type ReviewTable = typeof notes | typeof words;

function reviewFilter(table: ReviewTable, query: GetReviewListQueryDto) {
  if (query.source === "oldest") return undefined;
  if (query.source === "basket") return eq(table.inBasket, true);

  switch (query.preset) {
    case "week":
      return gte(
        table.createdAt,
        sql`date_trunc('week', now() at time zone ${query.timezone}) at time zone ${query.timezone}`,
      );
    case "never":
      return isNull(table.lastReviewedAt);
    case "month":
      return lt(table.lastReviewedAt, sql`now() - interval '1 month'`);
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
  query: GetReviewListQueryDto,
) {
  return db
    .select({
      id: words.id,
      term: words.term,
      meaning: words.meaning,
      inBasket: words.inBasket,
      createdAt: words.createdAt,
      lastReviewedAt: words.lastReviewedAt,
    })
    .from(words)
    .where(and(eq(words.userId, userId), reviewFilter(words, query)))
    .orderBy(...reviewOrder(words))
    .limit(query.source === "oldest" ? query.limit : REVIEW_LIST_MAX);
}

export function selectReviewWordCards(
  db: DBType,
  userId: string,
  ids: string[],
) {
  return db
    .select()
    .from(words)
    .where(and(eq(words.userId, userId), inArray(words.id, ids)));
}

export async function updateLastReviewedAt(
  db: DBType,
  target: "note" | "word",
  userId: string,
  id: string,
) {
  const table = target === "note" ? notes : words;
  const [item] = await db
    .update(table)
    .set({
      lastReviewedAt: sql`clock_timestamp()`,
      updatedAt: sql`${table.updatedAt}`,
    })
    .where(and(eq(table.userId, userId), eq(table.id, id)))
    .returning({ id: table.id, lastReviewedAt: table.lastReviewedAt });

  return item ?? null;
}
