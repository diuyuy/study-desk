"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteWord } from "../../_apis/word.api";
import { wordQueryKeys } from "../word-query-keys";

/** 삭제 후 목록·태그(개수 포함)를 모두 다시 불러온다. */
export function useDeleteWordMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteWord,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: wordQueryKeys.all }),
  });
}
