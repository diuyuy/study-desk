"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteFolder } from "../../_apis/folder.api";
import { setNoteTreeData } from "../note-cache";
import { noteQueryKeys } from "../note-query-keys";

/** 하위 폴더·노트까지 함께 삭제되므로, 응답의 ID 목록으로 트리와 상세 캐시를 정리한다. */
export function useDeleteFolderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteFolder,
    onSuccess: ({ id, deletedFolderIds, deletedNoteIds }) => {
      const folderIds = new Set([id, ...deletedFolderIds]);
      const noteIds = new Set(deletedNoteIds);

      setNoteTreeData(queryClient, (tree) => ({
        folders: tree.folders.filter((folder) => !folderIds.has(folder.id)),
        notes: tree.notes.filter((note) => !noteIds.has(note.id)),
      }));
      for (const noteId of noteIds) {
        queryClient.removeQueries({ queryKey: noteQueryKeys.detail(noteId) });
      }
    },
  });
}
