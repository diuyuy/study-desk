"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFolder } from "../../_apis/folder.api";
import { setNoteTreeData } from "../note-cache";

/** 생성된 폴더를 트리 캐시에 바로 추가한다. */
export function useCreateFolderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createFolder,
    onSuccess: (folder) => {
      setNoteTreeData(queryClient, (tree) => ({
        ...tree,
        folders: [...tree.folders, folder],
      }));
    },
  });
}
