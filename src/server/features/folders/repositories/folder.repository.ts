import { folders, notes } from "@/db/schemas/schemas";
import type { CreateFolderRequestDto } from "@/shared/schemas/folders";
import type { DBType } from "@/types/db-type";
import { and, eq, inArray, isNull, ne, sql } from "drizzle-orm";

type Transaction = Parameters<Parameters<DBType["transaction"]>[0]>[0];

export async function lockFolderTree(db: Transaction, userId: string) {
  // Serialize changes to this user's tree until the transaction ends.
  await db.execute(sql`
    select pg_advisory_xact_lock(hashtextextended(${"folders:" + userId}, 0))
  `);
}

export async function selectFolder(
  db: Transaction,
  userId: string,
  id: string,
) {
  const [folder] = await db
    .select()
    .from(folders)
    .where(and(eq(folders.userId, userId), eq(folders.id, id)));

  return folder ?? null;
}

export async function hasSiblingFolder(
  db: Transaction,
  userId: string,
  { parentFolderId, name }: CreateFolderRequestDto,
  excludedId?: string,
) {
  const [sibling] = await db
    .select({ id: folders.id })
    .from(folders)
    .where(
      and(
        eq(folders.userId, userId),
        parentFolderId === null
          ? isNull(folders.parentFolderId)
          : eq(folders.parentFolderId, parentFolderId),
        eq(folders.name, name),
        excludedId === undefined ? undefined : ne(folders.id, excludedId),
      ),
    )
    .limit(1);

  return sibling !== undefined;
}

export async function insertFolder(
  db: Transaction,
  userId: string,
  dto: CreateFolderRequestDto,
) {
  const [folder] = await db
    .insert(folders)
    .values({ userId, name: dto.name, parentFolderId: dto.parentFolderId })
    .returning();

  return folder ?? null;
}

export async function updateFolder(
  db: Transaction,
  userId: string,
  id: string,
  changes: Partial<CreateFolderRequestDto>,
) {
  const [folder] = await db
    .update(folders)
    .set(changes)
    .where(and(eq(folders.userId, userId), eq(folders.id, id)))
    .returning();

  return folder ?? null;
}

export async function hasFolderAncestor(
  db: Transaction,
  userId: string,
  parentFolderId: string,
  id: string,
) {
  const result = await db.execute<{ found: boolean }>(sql`
    with recursive ancestors as (
      select ${folders.id}, ${folders.parentFolderId}
      from ${folders}
      where ${folders.userId} = ${userId} and ${folders.id} = ${parentFolderId}
      union
      select ${folders.id}, ${folders.parentFolderId}
      from ${folders}
      join ancestors on ${folders.id} = ancestors.parent_folder_id
      where ${folders.userId} = ${userId}
    )
    select exists (select 1 from ancestors where id = ${id}) as found
  `);

  return result.rows[0]?.found ?? false;
}

export async function selectFolderDeletionIds(
  db: Transaction,
  userId: string,
  id: string,
) {
  const result = await db.execute<{
    deletedFolderIds: string[];
    deletedNoteIds: string[];
  }>(sql`
    with recursive subtree as (
      select ${folders.id}
      from ${folders}
      where ${folders.userId} = ${userId} and ${folders.id} = ${id}
      union
      select ${folders.id}
      from ${folders}
      join subtree on ${folders.parentFolderId} = subtree.id
      where ${folders.userId} = ${userId}
    )
    select
      array(select id from subtree where id <> ${id}) as "deletedFolderIds",
      array(
        select ${notes.id}
        from ${notes}
        join subtree on ${notes.folderId} = subtree.id
        where ${notes.userId} = ${userId}
      ) as "deletedNoteIds"
  `);

  return result.rows[0];
}

export async function deleteFolder(
  db: Transaction,
  userId: string,
  id: string,
) {
  const [folder] = await db
    .delete(folders)
    .where(and(eq(folders.userId, userId), eq(folders.id, id)))
    .returning({ id: folders.id });

  return folder ?? null;
}

/** 사용자의 폴더 전체. 여러 항목을 옮기거나 지울 때 조상 관계·이름 충돌을 한 번에 판단하는 데 쓴다. */
export async function selectFolders(db: Transaction, userId: string) {
  return db.select().from(folders).where(eq(folders.userId, userId));
}

export async function updateFoldersParent(
  db: Transaction,
  userId: string,
  ids: string[],
  parentFolderId: string | null,
) {
  if (!ids.length) return [];

  return db
    .update(folders)
    .set({ parentFolderId })
    .where(and(eq(folders.userId, userId), inArray(folders.id, ids)))
    .returning();
}

/** 하위 폴더·노트는 FK 의 on delete cascade 로 함께 지워진다. */
export async function deleteFolders(
  db: Transaction,
  userId: string,
  ids: string[],
) {
  if (!ids.length) return [];

  return db
    .delete(folders)
    .where(and(eq(folders.userId, userId), inArray(folders.id, ids)))
    .returning({ id: folders.id });
}
