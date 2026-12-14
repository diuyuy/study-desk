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

const updateItem =
  <Item extends { id: string }>(id: string, patch: Partial<Item>) =>
  <T extends { items: Item[] }>(data: T | undefined) =>
    data && {
      ...data,
      items: data.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    };

/**
 * 복습 결과(복습 시각·SM-2 상태)를 캐시된 복습 목록·플래시카드에 반영한다.
 * 진행 중인 복습 세션이 바뀌지 않도록 복습 목록은 stale 표시만 하고 즉시 다시 불러오지 않는다.
 * 단어 목록은 "복습 추천 순"·"복습 오래된 순" 정렬이 바뀔 수 있어 다시 불러온다.
 */
export function useCompleteWordReviewMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: completeWordReview,
    onSuccess: ({
      id,
      lastReviewedAt,
      easeFactor,
      intervalDays,
      repetitions,
    }) => {
      queryClient.setQueriesData<ReviewWordsData>(
        { queryKey: reviewQueryKeys.wordLists() },
        updateItem<ReviewWordsData["items"][number]>(id, {
          lastReviewedAt,
          easeFactor,
          intervalDays,
          // 방금 복습했으므로 경과 일수가 0 이다.
          priority: 0,
        }),
      );
      queryClient.setQueriesData<ReviewWordCardsData>(
        { queryKey: reviewQueryKeys.wordCardsAll() },
        updateItem<ReviewWordCardsData["items"][number]>(id, {
          lastReviewedAt,
          reviewState: { easeFactor, intervalDays, repetitions },
        }),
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
