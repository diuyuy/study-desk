"use client";

import { toast } from "@/components/ui";
import { useState } from "react";
import type { NotePatch } from "../../_components/detail/note-detail";
import type {
  DeleteTarget,
  MoveRequest,
} from "../../_components/explorer/note-explorer";
import { folderAt, movedFolderPath } from "../../_lib/move-entry";
import type { NoteTree } from "../../_lib/note-tree";
import { uniqueFolderName } from "../../_lib/unique-folder-name";
import type { FolderExpansion } from "../view/use-folder-expansion";
import type { OpenNote } from "../view/use-open-note";
import { useBatchDeleteMutation } from "./use-batch-delete-mutation";
import { useBatchMoveMutation } from "./use-batch-move-mutation";
import { useCreateFolderMutation } from "./use-create-folder-mutation";
import { useCreateNoteMutation } from "./use-create-note-mutation";
import { useDeleteFolderMutation } from "./use-delete-folder-mutation";
import { useDeleteNoteMutation } from "./use-delete-note-mutation";
import { useMoveFolderMutation } from "./use-move-folder-mutation";
import { useMoveNoteMutation } from "./use-move-note-mutation";
import { useRenameFolderMutation } from "./use-rename-folder-mutation";
import { useUpdateNoteBasketMutation } from "./use-update-note-basket-mutation";
import { useUpdateNoteMutation } from "./use-update-note-mutation";

const showError = (title: string) => (error: Error) =>
  toast.error(title, { description: error.message });

/**
 * 노트·폴더의 생성·이동·이름 변경·삭제 등 서버 변경을 맡는다.
 * 변경에 맞춰 탐색기 펼침 상태와 열린 노트(URL)도 함께 맞춘다.
 */
export function useNoteActions({
  tree,
  expansion,
  openNote,
}: {
  tree: NoteTree;
  expansion: FolderExpansion;
  openNote: OpenNote;
}) {
  const createNote = useCreateNoteMutation();
  const updateNote = useUpdateNoteMutation();
  const updateNoteBasket = useUpdateNoteBasketMutation();
  const moveNote = useMoveNoteMutation();
  const deleteNote = useDeleteNoteMutation();
  const createFolder = useCreateFolderMutation();
  const renameFolder = useRenameFolderMutation();
  const moveFolder = useMoveFolderMutation();
  const deleteFolder = useDeleteFolderMutation();
  const batchDelete = useBatchDeleteMutation();
  const batchMove = useBatchMoveMutation();

  /** 바로 이름 변경 입력창을 띄울 새 폴더의 경로 키. 입력창이 뜨면 비운다. */
  const [renameRequest, setRenameRequest] = useState<string | null>(null);
  /** 방금 만든 노트의 id. 상세 화면이 편집 모드로 열리고 제목 입력란에 포커스한다. */
  const [newNoteId, setNewNoteId] = useState<string | null>(null);

  /** 폴더 경로에 해당하는 폴더 id. 빈 경로(루트)면 null, 없는 폴더면 undefined. */
  function folderIdAt(folderPath: string[]) {
    return folderPath.length
      ? tree.folderIdByKey.get(JSON.stringify(folderPath))
      : null;
  }

  function move(request: MoveRequest) {
    const { target } = request;
    const targetId = folderIdAt(target);
    if (targetId === undefined) return;

    if (request.kind === "selection") {
      // 선택은 id 로 저장하므로 옮긴 뒤에도 그대로 유지된다.
      const { noteIds, folderIds, folderPaths } = request.selection;
      const moves = folderPaths.map((folderPath) => ({
        from: folderPath,
        to: movedFolderPath(folderPath, target),
      }));
      batchMove.mutate(
        { noteIds, folderIds, targetFolderId: targetId },
        {
          onError: (error) => {
            moves.forEach(({ from, to }) => expansion.rebase(to, from));
            showError("선택한 항목을 옮기지 못했어요")(error);
          },
        },
      );
      moves.forEach(({ from, to }) => expansion.rebase(from, to));
      expansion.expandPath(target);
      return;
    }

    if (request.kind === "note") {
      moveNote.mutate(
        { id: request.noteId, folderId: targetId },
        { onError: showError("노트를 옮기지 못했어요") },
      );
      expansion.expandPath(target);
      return;
    }

    const { folderPath } = request;
    const id = folderIdAt(folderPath);
    if (!id) return;
    const nextPath = movedFolderPath(folderPath, target);
    moveFolder.mutate(
      { id, parentFolderId: targetId },
      {
        onError: (error) => {
          expansion.rebase(nextPath, folderPath);
          showError("폴더를 옮기지 못했어요")(error);
        },
      },
    );
    expansion.rebase(folderPath, nextPath);
    expansion.expandPath(target);
  }

  function renameFolderAt(folderPath: string[], name: string) {
    const id = folderIdAt(folderPath);
    if (!id) return;
    const nextPath = [...folderPath.slice(0, -1), name];
    renameFolder.mutate(
      { id, name },
      {
        onSuccess: () => expansion.rebase(folderPath, nextPath),
        onError: showError("폴더 이름을 바꾸지 못했어요"),
      },
    );
  }

  /** 노트를 지우거나, 폴더를 하위 폴더·노트째로 지운다. 여러 항목을 고른 경우에는 한 번에 지운다. */
  function remove(target: DeleteTarget) {
    if (target.kind === "selection") {
      const { noteIds, folderIds, folderPaths } = target;
      // 선택은 지워진 항목이 트리에서 사라지면 저절로 비워진다.
      batchDelete.mutate(
        { noteIds, folderIds },
        {
          onSuccess: ({ deletedNoteIds }) => {
            openNote.closeIfRemoved(new Set(deletedNoteIds));
            expansion.prune(folderPaths);
          },
          onError: showError("선택한 항목을 삭제하지 못했어요"),
        },
      );
      return;
    }

    if (target.kind === "note") {
      deleteNote.mutate(target.noteId, {
        onSuccess: ({ id }) => openNote.closeIfRemoved(new Set([id])),
        onError: showError("노트를 삭제하지 못했어요"),
      });
      return;
    }

    const { folderPath } = target;
    const id = folderIdAt(folderPath);
    if (!id) return;
    deleteFolder.mutate(id, {
      onSuccess: ({ deletedNoteIds }) => {
        openNote.closeIfRemoved(new Set(deletedNoteIds));
        expansion.prune([folderPath]);
      },
      onError: showError("폴더를 삭제하지 못했어요"),
    });
  }

  /** `target` 폴더(빈 배열이면 루트)에 빈 노트를 만들고 바로 연다. */
  function createNoteIn(target: string[]) {
    const folderId = folderIdAt(target);
    if (folderId === undefined || createNote.isPending) return;
    createNote.mutate(
      { folderId },
      {
        onSuccess: (note) => {
          setNewNoteId(note.id);
          openNote.navigateToNote(note.id);
          // 새 노트가 탐색기에서 보이도록 대상 폴더를 펼친다.
          expansion.expandPath(target);
        },
        onError: showError("노트를 만들지 못했어요"),
      },
    );
  }

  /** `target` 폴더(빈 배열이면 루트)에 빈 폴더를 만든다. 폴더는 이름 경로로 구분하므로 겹치지 않는 이름을 붙인다. */
  function createFolderIn(target: string[]) {
    const parentFolderId = folderIdAt(target);
    const siblings = target.length
      ? folderAt(tree.entries, target)?.children
      : tree.entries;

    if (parentFolderId === undefined || !siblings || createFolder.isPending) {
      return;
    }

    const name = uniqueFolderName(siblings);
    createFolder.mutate(
      { parentFolderId, name },
      {
        onSuccess: () => {
          // 새 폴더가 탐색기에서 보이도록 대상 폴더를 펼치고, 바로 이름을 고칠 수 있게 한다.
          expansion.expandPath(target);
          setRenameRequest(JSON.stringify([...target, name]));
        },
        onError: showError("폴더를 만들지 못했어요"),
      },
    );
  }

  /** 자동 저장에서 호출한다. 실패하면 상세 화면이 저장 상태로 알려 준다. */
  async function saveNote(id: string, patch: Partial<NotePatch>) {
    await updateNote.mutateAsync({ id, dto: patch });
    return undefined;
  }

  function renameNote(id: string, title: string) {
    updateNote.mutate(
      { id, dto: { title } },
      { onError: showError("노트 제목을 바꾸지 못했어요") },
    );
  }

  /** 복습 바구니 담기/빼기. 즉시 반영하고 실패하면 되돌린다. */
  function setInBasket(id: string, inBasket: boolean) {
    updateNoteBasket.mutate(
      { id, inBasket },
      { onError: showError("복습 바구니를 변경하지 못했어요") },
    );
  }

  return {
    move,
    remove,
    createNoteIn,
    createFolderIn,
    renameFolder: renameFolderAt,
    renameNote,
    saveNote,
    setInBasket,
    isCreatingNote: createNote.isPending,
    isCreatingFolder: createFolder.isPending,
    renameRequest,
    clearRenameRequest: () => setRenameRequest(null),
    newNoteId,
    clearNewNoteId: () => setNewNoteId(null),
  };
}
