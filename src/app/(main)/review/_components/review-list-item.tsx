"use client";

import { Badge, Button } from "@/components/ui";
import {
  toggleSelectedWords,
  useReview,
} from "@/features/review/review-store";
import { BookOpen, ChevronRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { formatDate } from "../../words/_hooks/word-utils";
import type { ReviewListItem } from "../_hooks/use-review-items";

const rowStyle =
  "flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-2 py-4 hover:bg-surface-sunken";

type ReviewListItemRowProps = {
  item: ReviewListItem;
  /** 단어는 체크박스로 선택하고, 노트는 복습 화면으로 이동한다. */
  kind: "note" | "word";
  /** 넘기면 바구니에서 빼기 버튼을 보여준다. */
  onRemove?: (item: ReviewListItem) => void;
};

export function ReviewListItemRow({
  item,
  kind,
  onRemove,
}: ReviewListItemRowProps) {
  return (
    <li className="flex items-center gap-1">
      {kind === "word" ? (
        <WordRow item={item} />
      ) : (
        <Link className={rowStyle} href={`/review/notes/${item.id}`}>
          <BookOpen className="shrink-0 text-foreground-muted" size={18} />
          <ItemBody item={item} />
          <ChevronRight size={16} />
        </Link>
      )}
      {onRemove && (
        <Button
          size="icon"
          variant="ghost"
          className="text-danger hover:bg-danger-wash hover:text-danger"
          title="바구니에서 빼기"
          aria-label={`${item.title} 바구니에서 빼기`}
          onClick={() => onRemove(item)}
        >
          <Trash2 aria-hidden className="size-4" />
        </Button>
      )}
    </li>
  );
}

function WordRow({ item }: { item: ReviewListItem }) {
  const checked = useReview((state) =>
    state.selected.some((word) => word.id === item.id),
  );

  return (
    <label className={rowStyle}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) =>
          toggleSelectedWords(
            [{ id: item.id, term: item.title }],
            e.target.checked,
          )
        }
      />
      <ItemBody item={item} />
    </label>
  );
}

function ItemBody({ item }: { item: ReviewListItem }) {
  return (
    <>
      <span className="min-w-0 flex-1">
        <strong className="block wrap-break-word">{item.title}</strong>
        <span className="block text-small text-foreground-muted">
          {item.detail}
        </span>
      </span>
      <span className="flex max-w-24 flex-col items-end gap-1 text-right text-xs text-foreground-muted sm:max-w-none">
        {item.status && (
          <Badge tone={item.status.tone}>{item.status.label}</Badge>
        )}
        {item.lastReviewedAt
          ? `마지막 복습 ${formatDate(item.lastReviewedAt)}`
          : !item.status && "복습한 적 없음"}
      </span>
    </>
  );
}
