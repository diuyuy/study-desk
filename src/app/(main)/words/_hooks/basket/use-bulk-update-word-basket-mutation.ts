"use client";

import type { GetWordsResponseDto } from "@/shared/schemas/words";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  bulkUpdateWordBasket,
  type BulkUpdateWordBasketParams,
} from "../../_apis/word.api";
import { updateReviewBasket } from "../../../review/_hooks/review-basket-cache";
import { reviewQueryKeys } from "../../../review/_hooks/review-query-keys";
import { wordQueryKeys } from "../word-query-keys";

type WordsData = GetWordsResponseDto["data"];

/** 여러 단어의 바구니 상태를 즉시 반영(낙관적 업데이트)하고, 실패하면 이전 상태로 되돌린다. */
export function useBulkUpdateWordBasketMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: BulkUpdateWordBasketParams) =>
      bulkUpdateWordBasket(variables),
    onMutate: async ({ ids, inBasket }) => {
      await queryClient.cancelQueries({ queryKey: wordQueryKeys.lists() });

      const previousLists = queryClient.getQueriesData<WordsData>({
        queryKey: wordQueryKeys.lists(),
      });
      const targetIds = new Set(ids);

      queryClient.setQueriesData<WordsData>(
        { queryKey: wordQueryKeys.lists() },
        (data) =>
          data && {
            ...data,
            items: data.items.map((word) =>
              targetIds.has(word.id) ? { ...word, inBasket } : word,
            ),
          },
      );

      const previousBasket = await updateReviewBasket(
        queryClient,
        reviewQueryKeys.wordBasket(),
        ids,
        inBasket,
      );

      return { previousLists, previousBasket };
    },
    onError: (_error, _variables, context) => {
      context?.previousLists.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data);
      });
      queryClient.setQueryData(
        reviewQueryKeys.wordBasket(),
        context?.previousBasket,
      );
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: wordQueryKeys.lists() }),
        queryClient.invalidateQueries({
          queryKey: reviewQueryKeys.wordBasket(),
        }),
      ]),
  });
}
