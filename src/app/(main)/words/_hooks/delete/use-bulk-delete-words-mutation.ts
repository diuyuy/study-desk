"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { bulkDeleteWords } from "../../_apis/word.api";
import { wordQueryKeys } from "../word-query-keys";

/** 일괄 삭제 후 목록·태그(개수 포함)를 모두 다시 불러온다. */
export function useBulkDeleteWordsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: bulkDeleteWords,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: wordQueryKeys.all }),
  });
}
