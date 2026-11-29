"use client";

import { useQuery } from "@tanstack/react-query";
import { getReviewWordCards } from "../_apis/review.api";
import { REVIEW_STALE_TIME, reviewQueryKeys } from "./review-query-keys";

/** 복습할 단어 ID 목록으로 플래시카드 데이터를 불러온다. ID가 없으면 요청하지 않는다. */
export function useReviewWordCardsQuery(ids: string[]) {
  return useQuery({
    queryKey: reviewQueryKeys.wordCards(ids),
    queryFn: () => getReviewWordCards(ids),
    enabled: ids.length > 0,
    staleTime: REVIEW_STALE_TIME,
  });
}
