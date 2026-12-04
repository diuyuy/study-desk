"use client";

import { Button, buttonStyles } from "@/components/ui";
import {
  toggleSelectedWords,
  useReview,
} from "@/features/review/review-store";
import Link from "next/link";
import { useState } from "react";

/** 선택한 단어를 확인·해제하고 단어 복습을 시작하는 하단 고정 바 */
export function ReviewSelectionBar() {
  const selected = useReview((state) => state.selected);
  const [expanded, setExpanded] = useState(false);
  const count = selected.length;

  return (
    <aside className="sticky bottom-0 mt-auto rounded-xl border border-border bg-surface p-3 shadow-sm">
      {expanded && count > 0 && (
        <div className="mb-3 flex max-h-32 flex-wrap gap-2 overflow-auto">
          {selected.map((word) => (
            <Button
              variant="secondary"
              size="sm"
              key={word.id}
              aria-label={`${word.term} 선택 해제`}
              onClick={() => toggleSelectedWords([word], false)}
            >
              {word.term} ×
            </Button>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <Button
          size="sm"
          variant="ghost"
          aria-expanded={expanded}
          disabled={!count}
          onClick={() => setExpanded(!expanded)}
        >
          선택 {count}개 {expanded ? "접기" : "보기"}
        </Button>
        {count ? (
          <Link
            className={buttonStyles()}
            href={`/review/words?ids=${selected.map((word) => word.id).join(",")}`}
          >
            {count}개 복습하기
          </Link>
        ) : (
          <Button disabled>복습하기</Button>
        )}
      </div>
    </aside>
  );
}
