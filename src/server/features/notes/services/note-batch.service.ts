import { RESPONSE_STATUS } from "@/constants/response-status";
import type { folders } from "@/db/schemas/schemas";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import type {
  BatchDeleteEntriesRequestDto,
  BatchDeleteEntriesResponseDto,
  BatchEntryIdsDto,
  BatchMoveEntriesRequestDto,
  BatchMoveEntriesResponseDto,
} from "@/shared/schemas/notes";
import type { DBType } from "@/types/db-type";
import * as folderRepository from "../../folders/repositories/folder.repository";
import { mapFolder } from "../../folders/services/folder.service";
import * as noteRepository from "../repositories/note.repository";

type Transaction = Parameters<Parameters<DBType["transaction"]>[0]>[0];
type FolderRow = typeof folders.$inferSelect;

/** 사용자의 폴더 전체를 id 로 찾을 수 있게 둔 것. 조상 관계를 메모리에서 따라간다. */
type FolderIndex = ReadonlyMap<string, FolderRow>;

/** 요청한 노트·폴더를 확인하고, 다른 선택 폴더 안에 든 항목을 뺀 "가장 위" 항목만 돌려준다. */
type ResolvedEntries = {
  folderIndex: FolderIndex;
  /** 선택 폴더 안에 들어 있지 않은 폴더. 하위 항목은 이 폴더를 따라간다. */
  topFolders: FolderRow[];
  /** 선택 폴더 안에 들어 있지 않은 노트 */
  topNotes: { id: string; folderId: string | null }[];
};

const unique = (ids: string[]) => [
  ...new Set(ids.map((id) => id.toLowerCase())),
];

/** `folderId`(포함)에서 루트까지 올라가며 `selected` 에 든 폴더가 있는지 본다. */
function isWithin(
  folderIndex: FolderIndex,
  folderId: string | null,
  selected: ReadonlySet<string>,
) {
  const visited = new Set<string>();
  let current = folderId;
  while (current !== null && !visited.has(current)) {
    if (selected.has(current)) return true;
    visited.add(current);
    current = folderIndex.get(current)?.parentFolderId ?? null;
  }
  return false;
}

async function resolveEntries(
  tx: Transaction,
  userId: string,
  dto: BatchEntryIdsDto,
): Promise<ResolvedEntries> {
  const folderIds = unique(dto.folderIds);
  const noteIds = unique(dto.noteIds);

  const folderIndex: FolderIndex = new Map(
    (await folderRepository.selectFolders(tx, userId)).map((folder) => [
      folder.id,
      folder,
    ]),
  );
  const notes = await noteRepository.selectNoteLocations(tx, userId, noteIds);

  // 다른 사용자의 항목이거나 이미 지워진 항목이 섞여 있으면 아무것도 바꾸지 않는다.
  if (
    notes.length !== noteIds.length ||
    folderIds.some((id) => !folderIndex.has(id))
  ) {
    throw new CommonHttpException(RESPONSE_STATUS.NOT_FOUND);
  }

  const selected = new Set(folderIds);
  return {
    folderIndex,
    topFolders: folderIds
      .map((id) => folderIndex.get(id)!)
      .filter(
        (folder) => !isWithin(folderIndex, folder.parentFolderId, selected),
      ),
    topNotes: notes.filter(
      (note) => !isWithin(folderIndex, note.folderId, selected),
    ),
  };
}

/**
 * 여러 노트·폴더를 한 폴더(또는 루트)로 옮긴다. 하나라도 옮길 수 없으면 아무것도 옮기지 않는다.
 * - 선택한 폴더 자신이나 그 하위 폴더로는 옮길 수 없다.
 * - 폴더는 이름 경로로 구분하므로, 대상 폴더에 같은 이름의 폴더가 생기면 안 된다.
 */
export async function batchMoveEntries(
  db: DBType,
  userId: string,
  dto: BatchMoveEntriesRequestDto,
): Promise<BatchMoveEntriesResponseDto["data"]> {
  return db.transaction(async (tx) => {
    await folderRepository.lockFolderTree(tx, userId);

    const { folderIndex, topFolders, topNotes } = await resolveEntries(
      tx,
      userId,
      dto,
    );
    const targetFolderId = dto.targetFolderId?.toLowerCase() ?? null;

    if (targetFolderId !== null) {
      if (!folderIndex.has(targetFolderId)) {
        throw new CommonHttpException(RESPONSE_STATUS.NOT_FOUND);
      }
      const selected = new Set(topFolders.map(({ id }) => id));
      if (isWithin(folderIndex, targetFolderId, selected)) {
        throw new CommonHttpException(RESPONSE_STATUS.BAD_REQUEST);
      }
    }

    // 이미 대상 폴더에 있는 항목은 건너뛴다.
    const movingFolders = topFolders.filter(
      (folder) => folder.parentFolderId !== targetFolderId,
    );
    const movingNotes = topNotes.filter(
      (note) => note.folderId !== targetFolderId,
    );

    const movingIds = new Set(movingFolders.map(({ id }) => id));
    const names = new Set<string>();
    for (const folder of folderIndex.values()) {
      if (folder.parentFolderId === targetFolderId && !movingIds.has(folder.id))
        names.add(folder.name);
    }
    for (const { name } of movingFolders) {
      if (names.has(name)) {
        throw new CommonHttpException(RESPONSE_STATUS.FOLDER_ALREADY_EXISTS);
      }
      names.add(name);
    }

    const movedFolders = await folderRepository.updateFoldersParent(
      tx,
      userId,
      [...movingIds],
      targetFolderId,
    );
    const movedNotes = await noteRepository.updateNoteLocations(
      tx,
      userId,
      movingNotes.map(({ id }) => id),
      targetFolderId,
    );

    return { notes: movedNotes, folders: movedFolders.map(mapFolder) };
  });
}

/** 여러 노트·폴더를 지운다. 폴더는 하위 폴더·노트째로 지워진다. */
export async function batchDeleteEntries(
  db: DBType,
  userId: string,
  dto: BatchDeleteEntriesRequestDto,
): Promise<BatchDeleteEntriesResponseDto["data"]> {
  return db.transaction(async (tx) => {
    await folderRepository.lockFolderTree(tx, userId);

    const { folderIndex, topFolders, topNotes } = await resolveEntries(
      tx,
      userId,
      dto,
    );

    const selected = new Set(topFolders.map(({ id }) => id));
    const deletedFolderIds = [...folderIndex.values()]
      .filter((folder) => isWithin(folderIndex, folder.id, selected))
      .map(({ id }) => id);
    const notesInFolders = await noteRepository.selectNoteIdsInFolders(
      tx,
      userId,
      deletedFolderIds,
    );

    await noteRepository.deleteNotes(
      tx,
      userId,
      topNotes.map(({ id }) => id),
    );
    await folderRepository.deleteFolders(tx, userId, [...selected]);

    return {
      deletedFolderIds,
      deletedNoteIds: [...topNotes.map(({ id }) => id), ...notesInFolders],
    };
  });
}
