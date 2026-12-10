"use client";

import { type LucideIcon, Trash2, X } from "lucide-react";
import type { Ref } from "react";
import { Tooltip } from "@/components/ui";

export function ExplorerActionButton({
  ref,
  icon: Icon,
  label,
  onClick,
  expanded,
  controls,
}: {
  ref?: Ref<HTMLButtonElement>;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  /** 있으면 여닫는 버튼으로 보고 열린 상태를 표시한다. */
  expanded?: boolean;
  controls?: string;
}) {
  return (
    <Tooltip content={label} side="bottom">
      <button
        ref={ref}
        type="button"
        aria-label={label}
        aria-expanded={expanded}
        aria-controls={expanded ? controls : undefined}
        onClick={onClick}
        className={`grid size-8 shrink-0 place-items-center rounded-control transition-colors hover:bg-surface-sunken hover:text-foreground ${expanded ? "bg-surface-sunken text-foreground" : "text-foreground-muted"}`}
      >
        <Icon aria-hidden className="size-4" />
      </button>
    </Tooltip>
  );
}

/** 다중 선택 중에 버튼 줄 자리에 보여 주는 바: "N개 선택됨 · 삭제 · 선택 해제" */
export function SelectionBar({
  count,
  onDelete,
  onClear,
}: {
  count: number;
  onDelete: (button: HTMLButtonElement) => void;
  onClear: () => void;
}) {
  return (
    <div
      role="toolbar"
      aria-label="선택한 항목"
      className="mb-3 flex items-center gap-1 rounded-control bg-interactive-wash ps-3 pe-1"
    >
      <p aria-live="polite" className="me-auto text-small font-medium">
        {count}개 선택됨
      </p>
      <Tooltip content="선택한 항목 삭제" side="bottom">
        <button
          type="button"
          aria-label="선택한 항목 삭제"
          onClick={(event) => onDelete(event.currentTarget)}
          className="grid size-8 shrink-0 place-items-center rounded-control text-foreground-muted transition-colors hover:bg-danger-wash hover:text-danger"
        >
          <Trash2 aria-hidden className="size-4" />
        </button>
      </Tooltip>
      <Tooltip content="선택 해제 (Esc)" side="bottom">
        <button
          type="button"
          aria-label="선택 해제"
          onClick={onClear}
          className="grid size-8 shrink-0 place-items-center rounded-control text-foreground-muted transition-colors hover:bg-surface-sunken hover:text-foreground"
        >
          <X aria-hidden className="size-4" />
        </button>
      </Tooltip>
    </div>
  );
}
