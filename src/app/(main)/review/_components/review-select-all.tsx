"use client";

import {
  toggleSelectedWords,
  useReview,
} from "@/features/review/review-store";
import type { ReviewListItem } from "../_hooks/use-review-items";

/** 현재 목록의 단어를 한 번에 선택·해제한다. 일부만 선택되면 indeterminate 로 표시한다. */
export function ReviewSelectAll({ items }: { items: ReviewListItem[] }) {
  const selected = useReview((state) => state.selected);
  const selectedIds = new Set(selected.map((word) => word.id));
  const allSelected = items.every((item) => selectedIds.has(item.id));
  const someSelected = items.some((item) => selectedIds.has(item.id));

  return (
    <label className="flex items-center gap-2 text-small">
      <input
        type="checkbox"
        checked={allSelected}
        ref={(el) => {
          if (el) el.indeterminate = !allSelected && someSelected;
        }}
        onChange={(e) =>
          toggleSelectedWords(
            items.map((item) => ({ id: item.id, term: item.title })),
            e.target.checked,
          )
        }
      />
      현재 목록 전체 선택
    </label>
  );
}
