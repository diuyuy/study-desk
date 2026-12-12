"use client";

import { toast } from "@/components/ui";
import {
  type ReviewTab,
  toggleSelectedWords,
} from "@/features/review/review-store";
import { useUpdateNoteBasketMutation } from "../../notes/_hooks/actions/use-update-note-basket-mutation";
import { useUpdateWordBasketMutation } from "../../words/_hooks/basket/use-update-word-basket-mutation";
import type { ReviewListItem } from "./use-review-items";

/** 현재 탭의 항목을 복습 바구니에서 뺀다. 단어는 복습 선택 목록에서도 함께 제외한다. */
export function useRemoveFromBasket(tab: ReviewTab) {
  const { mutateAsync: updateNote } = useUpdateNoteBasketMutation();
  const { mutateAsync: updateWord } = useUpdateWordBasketMutation();

  // 연달아 빼도 항목마다 결과를 처리하도록 mutate 콜백 대신 mutateAsync 를 쓴다.
  return async (item: ReviewListItem) => {
    const variables = { id: item.id, inBasket: false };

    try {
      if (tab === "words") {
        await updateWord(variables);
        toggleSelectedWords([{ id: item.id, term: item.title }], false);
      } else {
        await updateNote(variables);
      }
      toast.success("복습 바구니에서 뺐어요");
    } catch (error) {
      toast.error("복습 바구니에서 빼지 못했어요", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };
}
