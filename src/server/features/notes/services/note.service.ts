import { RESPONSE_STATUS } from "@/constants/response-status";
import type { notes } from "@/db/schemas/schemas";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import { NoteContentSchema } from "@/shared/schemas/notes";
import type {
  CreateNoteRequestDto,
  DeleteNoteResponseDto,
  GetNoteTreeResponseDto,
  MoveNoteRequestDto,
  MoveNoteResponseDto,
  NoteDto,
  NoteSummaryDto,
  UpdateNoteBasketRequestDto,
  UpdateNoteBasketResponseDto,
  UpdateNoteRequestDto,
} from "@/shared/schemas/notes";
import type { DBType } from "@/types/db-type";
import {
  lockFolderTree,
  selectFolder,
} from "../../folders/repositories/folder.repository";
import * as noteRepository from "../repositories/note.repository";

type NoteRow = Omit<typeof notes.$inferSelect, "userId">;

function mapNoteSummary({
  id,
  folderId,
  title,
  inBasket,
  createdAt,
  updatedAt,
  lastReviewedAt,
}: Omit<NoteRow, "content">): NoteSummaryDto {
  return {
    id,
    folderId,
    title,
    inBasket,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    lastReviewedAt: lastReviewedAt?.toISOString() ?? null,
  };
}

function mapNote(note: NoteRow): NoteDto {
  return {
    ...mapNoteSummary(note),
    content: NoteContentSchema.parse(note.content),
  };
}

function requireNote<T>(note: T | null): T {
  if (!note) {
    throw new CommonHttpException(RESPONSE_STATUS.NOTE_NOT_FOUND);
  }

  return note;
}

async function requireTargetFolder(
  tx: Parameters<typeof selectFolder>[0],
  userId: string,
  folderId: string | null,
) {
  if (folderId !== null && !(await selectFolder(tx, userId, folderId))) {
    throw new CommonHttpException(RESPONSE_STATUS.NOT_FOUND);
  }
}

export async function getNoteTree(
  db: DBType,
  userId: string,
): Promise<GetNoteTreeResponseDto["data"]> {
  const { folders, notes } = await noteRepository.selectNoteTree(db, userId);

  return {
    folders: folders.map(({ createdAt, updatedAt, ...folder }) => ({
      ...folder,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    })),
    notes: notes.map(mapNoteSummary),
  };
}

export async function getNote(
  db: DBType,
  userId: string,
  id: string,
): Promise<NoteDto> {
  const note = await noteRepository.selectNote(db, userId, id);
  return mapNote(requireNote(note));
}

export async function createNote(
  db: DBType,
  userId: string,
  dto: CreateNoteRequestDto,
): Promise<NoteDto> {
  return db.transaction(async (tx) => {
    await lockFolderTree(tx, userId);
    await requireTargetFolder(tx, userId, dto.folderId);

    const note = await noteRepository.insertNote(tx, userId, dto);
    if (!note) {
      throw new CommonHttpException(RESPONSE_STATUS.INTERNAL_SERVER_ERROR);
    }

    return mapNote(note);
  });
}

export async function updateNote(
  db: DBType,
  userId: string,
  id: string,
  dto: UpdateNoteRequestDto,
): Promise<NoteSummaryDto> {
  const note = await noteRepository.updateNote(db, userId, id, dto);
  return mapNoteSummary(requireNote(note));
}

export async function updateNoteBasket(
  db: DBType,
  userId: string,
  id: string,
  dto: UpdateNoteBasketRequestDto,
): Promise<UpdateNoteBasketResponseDto["data"]> {
  const note = await noteRepository.updateNoteBasket(db, userId, id, dto);
  return requireNote(note);
}

export async function moveNote(
  db: DBType,
  userId: string,
  id: string,
  dto: MoveNoteRequestDto,
): Promise<MoveNoteResponseDto["data"]> {
  return db.transaction(async (tx) => {
    await lockFolderTree(tx, userId);

    const note = requireNote(
      await noteRepository.selectNoteLocation(tx, userId, id),
    );
    const folderId = dto.folderId?.toLowerCase() ?? null;
    await requireTargetFolder(tx, userId, folderId);

    if (note.folderId === folderId) {
      return note;
    }

    const moved = await noteRepository.updateNoteLocation(
      tx,
      userId,
      id,
      folderId,
    );
    return requireNote(moved);
  });
}

export async function deleteNote(
  db: DBType,
  userId: string,
  id: string,
): Promise<DeleteNoteResponseDto["data"]> {
  return db.transaction(async (tx) => {
    await lockFolderTree(tx, userId);
    const note = await noteRepository.deleteNote(tx, userId, id);
    return requireNote(note);
  });
}
