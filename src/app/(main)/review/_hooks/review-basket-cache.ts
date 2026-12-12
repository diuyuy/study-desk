import type { QueryClient, QueryKey } from "@tanstack/react-query";

type BasketData = { items: { id: string }[] };

/**
 * 복습 바구니 목록 캐시를 낙관적으로 갱신하고, 되돌릴 때 쓸 이전 데이터를 돌려준다.
 * 담을 때는 목록 항목을 만들 정보가 부족하므로 그대로 두고 invalidate 에 맡긴다.
 */
export async function updateReviewBasket(
  queryClient: QueryClient,
  queryKey: QueryKey,
  ids: string[],
  inBasket: boolean,
) {
  await queryClient.cancelQueries({ queryKey });
  const previous = queryClient.getQueryData<BasketData>(queryKey);

  if (!inBasket) {
    const targetIds = new Set(ids);
    queryClient.setQueryData<BasketData>(
      queryKey,
      (data) =>
        data && {
          ...data,
          items: data.items.filter((item) => !targetIds.has(item.id)),
        },
    );
  }

  return previous;
}
