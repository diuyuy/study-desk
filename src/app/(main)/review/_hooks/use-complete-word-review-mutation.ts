"use client";

import type {
  GetReviewWordCardsResponseDto,
  GetReviewWordsResponseDto,
} from "@/shared/schemas/reviews";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { wordQueryKeys } from "../../words/_hooks/word-query-keys";
import { completeWordReview } from "../_apis/review.api";
import { reviewQueryKeys } from "./review-query-keys";

type ReviewWordsData = GetReviewWordsResponseDto["data"];
type ReviewWordCardsData = GetReviewWordCardsResponseDto["data"];

const withLastReviewedAt =
  (id: string, lastReviewedAt: string) =>
  <T extends { items: { id: string; lastReviewedAt: string | null }[] }>(
    data: T | undefined,
  ) =>
    data && {
      ...data,
      items: data.items.map((item) =>
        item.id === id ? { ...item, lastReviewedAt } : item,
      ),
    };

/**
 * 복습 완료 시각을 캐시된 복습 목록·플래시카드에 반영한다.
 * 진행 중인 복습 세션이 바뀌지 않도록 복습 목록은 stale 표시만 하고 즉시 다시 불러오지 않는다.
 * 단어 목록은 "복습 오래된 순" 정렬이 바뀔 수 있어 다시 불러온다.
 */
export function useCompleteWordReviewMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: completeWordReview,
    onSuccess: ({ id, lastReviewedAt }) => {
      const update = withLastReviewedAt(id, lastReviewedAt);

      queryClient.setQueriesData<ReviewWordsData>(
        { queryKey: reviewQueryKeys.wordLists() },
        update,
      );
      queryClient.setQueriesData<ReviewWordCardsData>(
        { queryKey: reviewQueryKeys.wordCardsAll() },
        update,
      );

      return Promise.all([
        queryClient.invalidateQueries({
          queryKey: reviewQueryKeys.words(),
          refetchType: "none",
        }),
        queryClient.invalidateQueries({ queryKey: wordQueryKeys.lists() }),
      ]);
    },
  });
}
