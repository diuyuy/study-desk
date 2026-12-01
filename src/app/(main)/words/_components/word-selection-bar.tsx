"use client";

import { Button } from "@/components/ui";
import { ShoppingBasket, Trash2 } from "lucide-react";

type WordSelectionBarProps = {
  count: number;
  allSelected: boolean;
  someSelected: boolean;
  /** 바구니 일괄 변경 요청 중이면 바구니 버튼을 막는다 */
  basketPending?: boolean;
  onToggleAll: () => void;
  onSetBasket: (inBasket: boolean) => void;
  onDelete: () => void;
  onExit: () => void;
};

/**
 * 선택 모드에서 목록 위에 떠 있는 작업 바.
 * 스크롤하면 스크롤 영역 위쪽에 붙어(sticky) 긴 목록에서도 항상 손이 닿게 한다.
 * 좁은 화면에서는 버튼 문구를 숨기고 아이콘만 보여준다.
 */
export function WordSelectionBar({
  count,
  allSelected,
  someSelected,
  basketPending = false,
  onToggleAll,
  onSetBasket,
  onDelete,
  onExit,
}: WordSelectionBarProps) {
  const empty = count === 0;

  return (
    <div
      role="toolbar"
      aria-label="선택한 단어 작업"
      className="sticky top-4 z-20 flex items-center gap-2 rounded-card border border-border bg-surface px-3 py-2 shadow-floating sm:gap-3 sm:px-4"
    >
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-small select-none">
        <input
          type="checkbox"
          checked={allSelected}
          ref={(el) => {
            if (el) el.indeterminate = someSelected;
          }}
          onChange={onToggleAll}
          aria-label="이 페이지 단어 모두 선택"
          className="size-4 shrink-0 cursor-pointer accent-interactive"
        />
        <span aria-live="polite" className="truncate">
          {empty ? (
            <span className="text-foreground-muted">단어를 선택하세요</span>
          ) : (
            <>
              <span className="font-semibold">{count}개</span> 선택됨
            </>
          )}
        </span>
      </label>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={empty || basketPending}
          onClick={() => onSetBasket(true)}
          aria-label="바구니에 담기"
        >
          <ShoppingBasket aria-hidden className="size-4" />
          <span className="max-sm:hidden">바구니 담기</span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={empty || basketPending}
          onClick={() => onSetBasket(false)}
          aria-label="바구니에서 빼기"
        >
          <span className="max-sm:hidden">바구니에서 빼기</span>
          <span aria-hidden className="sm:hidden">
            빼기
          </span>
        </Button>
        <Button
          variant="danger"
          size="sm"
          disabled={empty}
          onClick={onDelete}
          aria-label="선택한 단어 삭제"
        >
          <Trash2 aria-hidden className="size-4" />
          <span className="max-sm:hidden">삭제</span>
        </Button>
        <Button variant="ghost" size="sm" onClick={onExit}>
          완료
        </Button>
      </div>
    </div>
  );
}
