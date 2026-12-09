"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { renameFolder } from "../../_apis/folder.api";
import { setNoteTreeData } from "../note-cache";

type RenameFolderVariables = {
  id: string;
  name: string;
};

/** 응답으로 받은 폴더로 트리 캐시를 교체한다. */
export function useRenameFolderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, name }: RenameFolderVariables) =>
      renameFolder(id, { name }),
    onSuccess: (folder) => {
      setNoteTreeData(queryClient, (tree) => ({
        ...tree,
        folders: tree.folders.map((f) => (f.id === folder.id ? folder : f)),
      }));
    },
  });
}
