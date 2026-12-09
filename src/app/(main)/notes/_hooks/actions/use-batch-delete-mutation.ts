"use client";

import type { BatchDeleteEntriesRequestDto } from "@/shared/schemas/notes";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { batchDeleteEntries } from "../../_apis/note.api";
import { setNoteTreeData } from "../note-cache";
import { noteQueryKeys } from "../note-query-keys";

/** 여러 노트·폴더를 지운다. 하위 폴더·노트까지 함께 지워지므로 응답의 ID 목록으로 트리와 상세 캐시를 정리한다. */
export function useBatchDeleteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: BatchDeleteEntriesRequestDto) => batchDeleteEntries(dto),
    onSuccess: ({ deletedFolderIds, deletedNoteIds }) => {
      const folderIds = new Set(deletedFolderIds);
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
