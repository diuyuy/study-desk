"use client";

import { toast } from "@/components/ui";
import { useBulkUpdateWordBasketMutation } from "./use-bulk-update-word-basket-mutation";
import { useUpdateWordBasketMutation } from "./use-update-word-basket-mutation";

function showBasketError(error: Error) {
  toast.error("단어장 바구니를 변경하지 못했어요", {
    description: error.message,
  });
}

export function useWordBasket({
  onBulkUpdated,
}: {
  onBulkUpdated: () => void;
}) {
  const basketMutation = useUpdateWordBasketMutation();
  const bulkBasketMutation = useBulkUpdateWordBasketMutation();

  function setOne(id: string, inBasket: boolean) {
    basketMutation.mutate({ id, inBasket }, { onError: showBasketError });
  }

  function setMany(ids: string[], inBasket: boolean) {
    bulkBasketMutation.mutate(
      { ids, inBasket },
      {
        onSuccess: ({ ids }) => {
          toast.success(
            inBasket
              ? `단어 ${ids.length}개를 바구니에 담았어요`
              : `단어 ${ids.length}개를 바구니에서 뺐어요`,
          );
          onBulkUpdated();
        },
        onError: showBasketError,
      },
    );
  }

  return { isBulkPending: bulkBasketMutation.isPending, setOne, setMany };
}
