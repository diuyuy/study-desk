"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateWord, type UpdateWordParams } from "../../_apis/word.api";
import { wordQueryKeys } from "../word-query-keys";

type UpdateWordVariables = {
  id: string;
  dto: UpdateWordParams;
};

/** 수정으로 정렬·필터 결과와 태그가 바뀔 수 있어 목록·태그를 모두 다시 불러온다. */
export function useUpdateWordMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: UpdateWordVariables) => updateWord(id, dto),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: wordQueryKeys.all }),
  });
}
