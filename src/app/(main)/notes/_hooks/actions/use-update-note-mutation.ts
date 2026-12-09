"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateNote, type UpdateNoteParams } from "../../_apis/note.api";
import { setNoteData, setNoteTreeData } from "../note-cache";

type UpdateNoteVariables = {
  id: string;
  dto: UpdateNoteParams;
};

/**
 * 자동 저장에서 자주 호출되므로 invalidate 로 다시 불러오지 않고 캐시를 직접 갱신한다.
 * (재요청 결과가 편집 중인 내용을 덮어쓰지 않도록)
 */
export function useUpdateNoteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: UpdateNoteVariables) => updateNote(id, dto),
    onSuccess: (summary, { id, dto }) => {
      setNoteTreeData(queryClient, (tree) => ({
        ...tree,
        notes: tree.notes.map((note) => (note.id === id ? summary : note)),
      }));
      setNoteData(queryClient, id, (note) => ({
        ...note,
        ...summary,
        ...(dto.content ? { content: dto.content } : {}),
      }));
    },
  });
}
