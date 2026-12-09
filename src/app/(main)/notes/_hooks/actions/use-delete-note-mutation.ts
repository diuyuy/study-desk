"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteNote } from "../../_apis/note.api";
import { setNoteTreeData } from "../note-cache";
import { noteQueryKeys } from "../note-query-keys";

/** 삭제된 노트를 트리에서 빼고 상세 캐시를 지운다. */
export function useDeleteNoteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteNote,
    onSuccess: ({ id }) => {
      setNoteTreeData(queryClient, (tree) => ({
        ...tree,
        notes: tree.notes.filter((note) => note.id !== id),
      }));
      queryClient.removeQueries({ queryKey: noteQueryKeys.detail(id) });
    },
  });
}
