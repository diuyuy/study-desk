"use client";

import { useQuery } from "@tanstack/react-query";
import { getWordTags } from "../../_apis/word.api";
import { WORD_STALE_TIME, wordQueryKeys } from "../word-query-keys";

export function useWordTagsQuery() {
  return useQuery({
    queryKey: wordQueryKeys.tags(),
    queryFn: getWordTags,
    staleTime: WORD_STALE_TIME,
  });
}
