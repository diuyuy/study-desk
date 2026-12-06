"use client";

import { useQuery } from "@tanstack/react-query";
import { getReviewWords, type GetReviewWordListParams } from "../_apis/review.api";
import { REVIEW_STALE_TIME, reviewQueryKeys } from "./review-query-keys";

export function useReviewWordsQuery(
  params: GetReviewWordListParams,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: reviewQueryKeys.wordList(params),
    queryFn: () => getReviewWords(params),
    enabled,
    staleTime: REVIEW_STALE_TIME,
  });
}
