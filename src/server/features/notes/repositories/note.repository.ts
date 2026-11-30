import { folders, notes } from "@/db/schemas/schemas";
import type {
  CreateNoteRequestDto,
  UpdateNoteBasketRequestDto,
  UpdateNoteRequestDto,
} from "@/shared/schemas/notes";
import type { DBType } from "@/types/db-type";
import { and, eq, inArray, sql } from "drizzle-orm";

type Transaction = Parameters<Parameters<DBType["transaction"]>[0]>[0];

const noteSummary = {
  id: notes.id,
  folderId: notes.folderId,
  title: notes.title,
  inBasket: notes.inBasket,
  createdAt: notes.createdAt,
  updatedAt: notes.updatedAt,
  lastReviewedAt: notes.lastReviewedAt,
};

const noteLocation = { id: notes.id, folderId: notes.folderId };

export async function selectNoteTree(db: DBType, userId: string) {
  return db.transaction(
    async (tx) => {
      const folderRows = await tx
        .select({
          id: folders.id,
          parentFolderId: folders.parentFolderId,
          name: folders.name,
          createdAt: folders.createdAt,
          updatedAt: folders.updatedAt,
        })
        .from(folders)
        .where(eq(folders.userId, userId));

      const noteRows = await tx
        .select(noteSummary)
        .from(notes)
        .where(eq(notes.userId, userId));

      return { folders: folderRows, notes: noteRows };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

export async function selectNote(db: DBType, userId: string, id: string) {
  const [note] = await db
    .select({ ...noteSummary, content: notes.content })
    .from(notes)
    .where(and(eq(notes.id, id), eq(notes.userId, userId)));

  return note ?? null;
}

export async function insertNote(
  db: Transaction,
  userId: string,
  dto: CreateNoteRequestDto,
) {
  const [note] = await db
    .insert(notes)
    .values({ ...dto, userId })
    .returning({ ...noteSummary, content: notes.content });

  return note ?? null;
}

export async function updateNote(
  db: DBType,
  userId: string,
  id: string,
  dto: UpdateNoteRequestDto,
) {
  const [note] = await db
    .update(notes)
    .set(dto)
    .where(and(eq(notes.id, id), eq(notes.userId, userId)))
    .returning(noteSummary);

  return note ?? null;
}

export async function updateNoteBasket(
  db: DBType,
  userId: string,
  id: string,
  { inBasket }: UpdateNoteBasketRequestDto,
) {
  const [note] = await db
    .update(notes)
    .set({ inBasket, updatedAt: sql`${notes.updatedAt}` })
    .where(and(eq(notes.id, id), eq(notes.userId, userId)))
    .returning({ id: notes.id, inBasket: notes.inBasket });

  return note ?? null;
}

export async function selectNoteLocation(
  db: Transaction,
  userId: string,
  id: string,
) {
  const [note] = await db
    .select(noteLocation)
    .from(notes)
    .where(and(eq(notes.id, id), eq(notes.userId, userId)));

  return note ?? null;
}

export async function updateNoteLocation(
  db: Transaction,
  userId: string,
  id: string,
  folderId: string | null,
) {
  const [note] = await db
    .update(notes)
    .set({ folderId, updatedAt: sql`${notes.updatedAt}` })
    .where(and(eq(notes.id, id), eq(notes.userId, userId)))
    .returning(noteLocation);

  return note ?? null;
}

export async function deleteNote(db: Transaction, userId: string, id: string) {
  const [note] = await db
    .delete(notes)
    .where(and(eq(notes.id, id), eq(notes.userId, userId)))
    .returning({ id: notes.id });

  return note ?? null;
}

export async function selectNoteLocations(
  db: Transaction,
  userId: string,
  ids: string[],
) {
  if (!ids.length) return [];

  return db
    .select(noteLocation)
    .from(notes)
    .where(and(eq(notes.userId, userId), inArray(notes.id, ids)));
}

export async function selectNoteIdsInFolders(
  db: Transaction,
  userId: string,
  folderIds: string[],
) {
  if (!folderIds.length) return [];

  const rows = await db
    .select({ id: notes.id })
    .from(notes)
    .where(and(eq(notes.userId, userId), inArray(notes.folderId, folderIds)));

  return rows.map(({ id }) => id);
}

export async function updateNoteLocations(
  db: Transaction,
  userId: string,
  ids: string[],
  folderId: string | null,
) {
  if (!ids.length) return [];

  return db
    .update(notes)
    .set({ folderId, updatedAt: sql`${notes.updatedAt}` })
    .where(and(eq(notes.userId, userId), inArray(notes.id, ids)))
    .returning(noteLocation);
}

export async function deleteNotes(
  db: Transaction,
  userId: string,
  ids: string[],
) {
  if (!ids.length) return [];

  return db
    .delete(notes)
    .where(and(eq(notes.userId, userId), inArray(notes.id, ids)))
    .returning({ id: notes.id });
}
