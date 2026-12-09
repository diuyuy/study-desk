"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { moveNote } from "../../_apis/note.api";
import {
  restoreNoteTree,
  setNoteData,
  setNoteTreeData,
  snapshotNoteTree,
} from "../note-cache";
import { noteQueryKeys } from "../note-query-keys";

type MoveNoteVariables = {
  id: string;
  /** null 이면 루트로 이동한다. */
  folderId: string | null;
};

/** 드래그 앤 드롭 결과를 즉시 반영(낙관적 업데이트)하고, 실패하면 이전 트리로 되돌린다. */
export function useMoveNoteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, folderId }: MoveNoteVariables) =>
      moveNote(id, { folderId }),
    onMutate: async ({ id, folderId }) => {
      const previousTree = await snapshotNoteTree(queryClient);

      setNoteTreeData(queryClient, (tree) => ({
        ...tree,
        notes: tree.notes.map((note) =>
          note.id === id ? { ...note, folderId } : note,
        ),
      }));

      return { previousTree };
    },
    onSuccess: ({ id, folderId }) => {
      setNoteData(queryClient, id, (note) => ({ ...note, folderId }));
    },
    onError: (_error, _variables, context) => {
      restoreNoteTree(queryClient, context?.previousTree);
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: noteQueryKeys.tree() }),
  });
}
