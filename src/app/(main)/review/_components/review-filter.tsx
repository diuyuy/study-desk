"use client";

import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import {
  REVIEW_LIMIT_OPTIONS,
  useReview,
} from "@/features/review/review-store";
import { ReviewPresetSchema } from "@/shared/schemas/reviews";
import { useId } from "react";

const modes = {
  oldest: "오래된 순",
  preset: "프리셋",
  basket: "복습 바구니",
} as const;

/** 조회 방식(오래된 순·프리셋·바구니)과 방식별 세부 조건 */
export function ReviewFilter() {
  const tab = useReview((state) => state.tab);
  const source = useReview((state) => state.source);
  const preset = useReview((state) => state.preset);
  const limit = useReview((state) => state.limits[state.tab]);
  const limitId = useId();
  const isWords = tab === "words";
  const noun = isWords ? "단어" : "노트";

  return (
    <section
      aria-label="조회 조건"
      className="space-y-4 rounded-xl border border-border bg-surface p-4"
    >
      <div className="flex flex-wrap gap-1">
        {(Object.keys(modes) as (keyof typeof modes)[]).map((key) => (
          <Button
            key={key}
            size="sm"
            aria-pressed={source === key}
            variant={source === key ? "primary" : "ghost"}
            onClick={() => useReview.setState({ source: key })}
          >
            {modes[key]}
          </Button>
        ))}
      </div>
      {source === "oldest" && (
        <div className="flex items-center gap-3 text-small">
          <label htmlFor={limitId}>조회 개수</label>
          <Select
            value={String(limit)}
            onValueChange={(v) =>
              useReview.setState((state) => ({
                limits: { ...state.limits, [tab]: Number(v) },
              }))
            }
          >
            <SelectTrigger id={limitId} className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REVIEW_LIMIT_OPTIONS[tab].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}개
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {source === "preset" && (
        <Select
          value={preset}
          onValueChange={(v) => {
            const parsed = ReviewPresetSchema.safeParse(v);
            if (parsed.success) useReview.setState({ preset: parsed.data });
          }}
        >
          <SelectTrigger aria-label="복습 프리셋" className="w-full sm:w-72">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="week">
              이번 주에 {isWords ? "추가한 단어" : "쓴 노트"}
            </SelectItem>
            <SelectItem value="never">한 번도 복습 안 한 {noun}</SelectItem>
            <SelectItem value="month">한 달 넘게 복습 안 한 {noun}</SelectItem>
          </SelectContent>
        </Select>
      )}
    </section>
  );
}
