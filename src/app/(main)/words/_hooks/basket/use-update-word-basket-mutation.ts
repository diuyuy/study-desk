"use client";

import type { GetWordsResponseDto } from "@/shared/schemas/words";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateWordBasket } from "../../_apis/word.api";
import { updateReviewBasket } from "../../../review/_hooks/review-basket-cache";
import { reviewQueryKeys } from "../../../review/_hooks/review-query-keys";
import { wordQueryKeys } from "../word-query-keys";

type UpdateWordBasketVariables = {
  id: string;
  inBasket: boolean;
};

type WordsData = GetWordsResponseDto["data"];

/** 바구니 토글은 즉시 반영(낙관적 업데이트)하고, 실패하면 이전 상태로 되돌린다. */
export function useUpdateWordBasketMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, inBasket }: UpdateWordBasketVariables) =>
      updateWordBasket(id, { inBasket }),
    onMutate: async ({ id, inBasket }) => {
      await queryClient.cancelQueries({ queryKey: wordQueryKeys.lists() });

      const previousLists = queryClient.getQueriesData<WordsData>({
        queryKey: wordQueryKeys.lists(),
      });

      queryClient.setQueriesData<WordsData>(
        { queryKey: wordQueryKeys.lists() },
        (data) =>
          data && {
            ...data,
            items: data.items.map((word) =>
              word.id === id ? { ...word, inBasket } : word,
            ),
          },
      );

      const previousBasket = await updateReviewBasket(
        queryClient,
        reviewQueryKeys.wordBasket(),
        [id],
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
