"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { moveFolder } from "../../_apis/folder.api";
import {
  restoreNoteTree,
  setNoteTreeData,
  snapshotNoteTree,
} from "../note-cache";
import { noteQueryKeys } from "../note-query-keys";

type MoveFolderVariables = {
  id: string;
  /** null 이면 루트로 이동한다. */
  parentFolderId: string | null;
};

/** 드래그 앤 드롭 결과를 즉시 반영(낙관적 업데이트)하고, 실패하면 이전 트리로 되돌린다. */
export function useMoveFolderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, parentFolderId }: MoveFolderVariables) =>
      moveFolder(id, { parentFolderId }),
    onMutate: async ({ id, parentFolderId }) => {
      const previousTree = await snapshotNoteTree(queryClient);

      setNoteTreeData(queryClient, (tree) => ({
        ...tree,
        folders: tree.folders.map((folder) =>
          folder.id === id ? { ...folder, parentFolderId } : folder,
        ),
      }));

      return { previousTree };
    },
    onError: (_error, _variables, context) => {
      restoreNoteTree(queryClient, context?.previousTree);
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: noteQueryKeys.tree() }),
  });
}
