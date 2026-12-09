"use client";

import type { BatchMoveEntriesRequestDto } from "@/shared/schemas/notes";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { batchMoveEntries } from "../../_apis/note.api";
import {
  restoreNoteTree,
  setNoteData,
  setNoteTreeData,
  snapshotNoteTree,
} from "../note-cache";
import { noteQueryKeys } from "../note-query-keys";

/**
 * 여러 노트·폴더를 한 폴더(targetFolderId 가 null 이면 루트)로 옮긴다.
 * 즉시 반영(낙관적 업데이트)하고, 실패하면 이전 트리로 되돌린다.
 * 선택한 폴더 안에 든 항목은 빼고(가장 위 항목만) 넘기는 것을 전제로 한다.
 */
export function useBatchMoveMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: BatchMoveEntriesRequestDto) => batchMoveEntries(dto),
    onMutate: async ({ noteIds, folderIds, targetFolderId }) => {
      const previousTree = await snapshotNoteTree(queryClient);
      const notes = new Set(noteIds);
      const folders = new Set(folderIds);

      setNoteTreeData(queryClient, (tree) => ({
        folders: tree.folders.map((folder) =>
          folders.has(folder.id)
            ? { ...folder, parentFolderId: targetFolderId }
            : folder,
        ),
        notes: tree.notes.map((note) =>
          notes.has(note.id) ? { ...note, folderId: targetFolderId } : note,
        ),
      }));

      return { previousTree };
    },
    onSuccess: ({ notes }) => {
      for (const { id, folderId } of notes) {
        setNoteData(queryClient, id, (note) => ({ ...note, folderId }));
      }
    },
    onError: (_error, _variables, context) => {
      restoreNoteTree(queryClient, context?.previousTree);
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: noteQueryKeys.tree() }),
  });
}
