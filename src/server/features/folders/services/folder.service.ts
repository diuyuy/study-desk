import { RESPONSE_STATUS } from "@/constants/response-status";
import type { folders } from "@/db/schemas/schemas";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import type {
  CreateFolderRequestDto,
  DeleteFolderResponseDto,
  FolderDto,
  MoveFolderRequestDto,
  RenameFolderRequestDto,
} from "@/shared/schemas/folders";
import type { DBType } from "@/types/db-type";
import * as folderRepository from "../repositories/folder.repository";

export function mapFolder({
  id,
  parentFolderId,
  name,
  createdAt,
  updatedAt,
}: typeof folders.$inferSelect): FolderDto {
  return {
    id,
    parentFolderId,
    name,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  };
}

function requireFolder<T>(folder: T | null): T {
  if (!folder) {
    throw new CommonHttpException(RESPONSE_STATUS.NOT_FOUND);
  }

  return folder;
}

export async function createFolder(
  db: DBType,
  userId: string,
  dto: CreateFolderRequestDto,
): Promise<FolderDto> {
  return db.transaction(async (tx) => {
    await folderRepository.lockFolderTree(tx, userId);

    if (dto.parentFolderId !== null) {
      requireFolder(
        await folderRepository.selectFolder(tx, userId, dto.parentFolderId),
      );
    }

    if (await folderRepository.hasSiblingFolder(tx, userId, dto)) {
      throw new CommonHttpException(RESPONSE_STATUS.ALREADY_EXISTS);
    }

    const folder = await folderRepository.insertFolder(tx, userId, dto);

    if (!folder) {
      throw new CommonHttpException(RESPONSE_STATUS.INTERNAL_SERVER_ERROR);
    }

    return mapFolder(folder);
  });
}

export async function renameFolder(
  db: DBType,
  userId: string,
  id: string,
  { name }: RenameFolderRequestDto,
): Promise<FolderDto> {
  return db.transaction(async (tx) => {
    await folderRepository.lockFolderTree(tx, userId);

    const folder = requireFolder(
      await folderRepository.selectFolder(tx, userId, id),
    );
    const { parentFolderId } = folder;

    if (
      await folderRepository.hasSiblingFolder(
        tx,
        userId,
        { parentFolderId, name },
        id,
      )
    ) {
      throw new CommonHttpException(RESPONSE_STATUS.ALREADY_EXISTS);
    }

    const renamed = await folderRepository.updateFolder(tx, userId, id, {
      name,
    });
    return mapFolder(requireFolder(renamed));
  });
}

export async function moveFolder(
  db: DBType,
  userId: string,
  id: string,
  dto: MoveFolderRequestDto,
): Promise<FolderDto> {
  return db.transaction(async (tx) => {
    await folderRepository.lockFolderTree(tx, userId);

    const folder = requireFolder(
      await folderRepository.selectFolder(tx, userId, id),
    );
    const parentFolderId = dto.parentFolderId?.toLowerCase() ?? null;

    if (parentFolderId !== null) {
      requireFolder(
        await folderRepository.selectFolder(tx, userId, parentFolderId),
      );

      if (
        await folderRepository.hasFolderAncestor(tx, userId, parentFolderId, id)
      ) {
        throw new CommonHttpException(RESPONSE_STATUS.BAD_REQUEST);
      }
    }

    if (folder.parentFolderId === parentFolderId) {
      return mapFolder(folder);
    }

    if (
      await folderRepository.hasSiblingFolder(
        tx,
        userId,
        { parentFolderId, name: folder.name },
        id,
      )
    ) {
      throw new CommonHttpException(RESPONSE_STATUS.FOLDER_ALREADY_EXISTS);
    }

    const moved = await folderRepository.updateFolder(tx, userId, id, {
      parentFolderId,
    });
    return mapFolder(requireFolder(moved));
  });
}

export async function deleteFolder(
  db: DBType,
  userId: string,
  id: string,
): Promise<DeleteFolderResponseDto["data"]> {
  return db.transaction(async (tx) => {
    await folderRepository.lockFolderTree(tx, userId);

    const deletedIds = await folderRepository.selectFolderDeletionIds(
      tx,
      userId,
      id,
    );
    const folder = requireFolder(
      await folderRepository.deleteFolder(tx, userId, id),
    );

    return { ...deletedIds, id: folder.id };
  });
}
