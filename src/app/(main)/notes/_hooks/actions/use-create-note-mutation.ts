"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createNote } from "../../_apis/note.api";
import { setNoteTreeData } from "../note-cache";
import { noteQueryKeys } from "../note-query-keys";

/** 생성된 노트를 트리와 상세 캐시에 바로 넣어, 이동 직후 추가 요청 없이 열 수 있게 한다. */
export function useCreateNoteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createNote,
    onSuccess: (note) => {
      queryClient.setQueryData(noteQueryKeys.detail(note.id), note);
      setNoteTreeData(queryClient, (tree) => ({
        ...tree,
        notes: [
          ...tree.notes,
          {
            id: note.id,
            folderId: note.folderId,
            title: note.title,
            inBasket: note.inBasket,
            createdAt: note.createdAt,
            updatedAt: note.updatedAt,
            lastReviewedAt: note.lastReviewedAt,
          },
        ],
      }));
    },
  });
}
