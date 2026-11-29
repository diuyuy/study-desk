"use client";

import { useQuery } from "@tanstack/react-query";
import { getReviewNotes, type GetReviewListParams } from "../_apis/review.api";
import { REVIEW_STALE_TIME, reviewQueryKeys } from "./review-query-keys";

export function useReviewNotesQuery(
  params: GetReviewListParams,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: reviewQueryKeys.noteList(params),
    queryFn: () => getReviewNotes(params),
    enabled,
    staleTime: REVIEW_STALE_TIME,
  });
}
