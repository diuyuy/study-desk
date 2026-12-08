"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createWord } from "../../_apis/word.api";
import { wordQueryKeys } from "../word-query-keys";

/** 생성 후 목록·태그(개수 포함)를 모두 다시 불러온다. */
export function useCreateWordMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createWord,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: wordQueryKeys.all }),
  });
}
