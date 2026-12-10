"use client";

import type { ReactNode } from "react";
import { Button, Skeleton } from "@/components/ui";

/** 트리를 불러오는 중이거나 실패했으면 안내를 보여 주고, 불러왔으면 children 을 그린다. */
export function ExplorerLoadState({
  status,
  onRetry,
  children,
}: {
  status: "pending" | "error" | "success";
  onRetry: () => void;
  children: ReactNode;
}) {
  if (status === "pending") {
    return (
      <div aria-hidden className="space-y-2 px-2">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-5/6" />
        <Skeleton className="h-8 w-2/3" />
      </div>
    );
  }
  if (status === "error") {
    return (
      <div role="alert" className="space-y-3 px-2 py-2">
        <p className="text-small text-foreground-muted">
          노트 목록을 불러오지 못했어요.
        </p>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          다시 시도
        </Button>
      </div>
    );
  }
  return children;
}
