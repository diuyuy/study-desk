"use client";

import { Button, Skeleton } from "@/components/ui";
import { useReview } from "@/features/review/review-store";
import { useReviewItems } from "../_hooks/use-review-items";
import { ReviewListItemRow } from "./review-list-item";
import { ReviewSelectAll } from "./review-select-all";

/** 현재 조건에 맞는 노트·단어 목록. 로딩·에러·빈 상태를 함께 처리한다. */
export function ReviewList() {
  const isWords = useReview((state) => state.tab === "words");
  const noun = isWords ? "단어" : "노트";
  const { items, isPending, isError, refetch } = useReviewItems();

  return (
    <section aria-busy={isPending}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-lead font-semibold">
          {isPending ? (
            <Skeleton className="h-6 w-20" />
          ) : (
            `${noun} ${items.length}개`
          )}
        </h2>
        {isWords && items.length > 0 && <ReviewSelectAll items={items} />}
      </div>
      {isPending ? (
        <ReviewListSkeleton />
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 py-8 text-small text-foreground-muted">
          <p>{noun} 목록을 불러오지 못했어요.</p>
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            다시 시도
          </Button>
        </div>
      ) : items.length === 0 ? (
        <>
          <ul className="border-y border-border" />
          <p className="py-8 text-center text-small text-foreground-muted">
            조건에 맞는 {noun}가 없어요. 다른 조건을 선택해 보세요.
          </p>
        </>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {items.map((item) => (
            <ReviewListItemRow
              key={item.id}
              item={item}
              kind={isWords ? "word" : "note"}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function ReviewListSkeleton() {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {Array.from({ length: 3 }, (_, i) => (
        <li key={i} className="flex items-center gap-3 px-2 py-4">
          <span className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3.5 w-1/2" />
          </span>
          <Skeleton className="h-3 w-20" />
        </li>
      ))}
    </ul>
  );
}
