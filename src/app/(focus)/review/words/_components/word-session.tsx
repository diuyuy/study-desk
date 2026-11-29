"use client";

import { useReviewWordCardsQuery } from "@/app/(main)/review/_hooks/use-review-word-cards-query";
import { Button, Skeleton } from "@/components/ui";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { BackLink } from "./back-link";
import { Cards } from "./cards";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function WordSession() {
  const rawIds = useSearchParams().get("ids") ?? "";
  // 잘못된 ID가 섞여 있으면 서버가 요청 전체를 거부하므로 미리 걸러 낸다.
  const ids = useMemo(
    () => [...new Set(rawIds.split(",").filter((id) => UUID_PATTERN.test(id)))],
    [rawIds],
  );
  const cardsQuery = useReviewWordCardsQuery(ids);

  if (ids.length === 0) return <Cards deck={[]} />;

  if (cardsQuery.isPending) {
    return (
      <div aria-busy="true" className="flex flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border px-4 py-2 sm:gap-4 sm:px-5">
          <BackLink compact />
          <Skeleton className="h-1.5 flex-1 rounded-full" />
        </header>
        <main className="flex flex-1 items-center justify-center px-5 py-8">
          <Skeleton className="h-64 w-full max-w-lg rounded-card sm:h-72" />
        </main>
      </div>
    );
  }

  if (cardsQuery.isError) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-8 text-center">
        <p role="alert" className="text-foreground-muted">
          복습할 단어를 불러오지 못했어요.
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => cardsQuery.refetch()}>
            다시 시도
          </Button>
          <BackLink />
        </div>
      </main>
    );
  }

  // 세션 도중 캐시가 갱신돼도 덱이 바뀌지 않도록 ID 목록으로 키를 고정한다.
  return <Cards key={ids.join(",")} deck={cardsQuery.data.items} />;
}
