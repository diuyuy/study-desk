"use client";

import { cn } from "@/lib/cn";
import { useDroppable } from "@dnd-kit/react";
import { type KeyboardEvent, useRef } from "react";
import {
  COLUMN_DROP_TYPE,
  COLUMN_META,
  type ColumnDropData,
  TODO_DRAG_TYPE,
  tabDropId,
  type TodoColumns,
} from "../_lib/todo-utils";
import { TODO_STATES, type TodoState } from "../_lib/todo-types";

export const columnPanelId = (state: TodoState) => `kanban-panel-${state}`;
const tabId = (state: TodoState) => `kanban-tab-${state}`;

/** 키 → 다음 탭 index (범위 밖이면 반대쪽 끝으로 돈다) */
const KEY_MOVES: Record<string, (index: number, count: number) => number> = {
  ArrowRight: (i) => i + 1,
  ArrowLeft: (i) => i - 1,
  Home: () => 0,
  End: (_, count) => count - 1,
};

type KanbanTabsProps = {
  columns: TodoColumns;
  active: TodoState;
  onChange: (state: TodoState) => void;
};

/**
 * 모바일(md 미만) 전용 컬럼 탭.
 * 카드를 탭 위로 끌고 오면 그 탭으로 바뀌고 카드가 해당 컬럼 맨 끝으로 들어간다.
 */
export function KanbanTabs({ columns, active, onChange }: KanbanTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);

  // 화살표·Home·End 로 탭 사이를 오가고 바로 선택한다 (WAI-ARIA Tabs, 자동 활성화)
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const move = KEY_MOVES[e.key];
    if (!move) return;
    e.preventDefault();
    const count = TODO_STATES.length;
    const index = TODO_STATES.indexOf(active);
    const state = TODO_STATES[(move(index, count) + count) % count];
    onChange(state);
    listRef.current
      ?.querySelector<HTMLButtonElement>(`#${tabId(state)}`)
      ?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="할 일 상태"
      onKeyDown={handleKeyDown}
      className="grid shrink-0 grid-cols-3 gap-1 rounded-card bg-surface-sunken p-1 md:hidden"
    >
      {TODO_STATES.map((state) => (
        <KanbanTab
          key={state}
          state={state}
          count={columns[state].length}
          selected={state === active}
          onSelect={() => onChange(state)}
        />
      ))}
    </div>
  );
}

function KanbanTab({
  state,
  count,
  selected,
  onSelect,
}: {
  state: TodoState;
  count: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const { ref, isDropTarget } = useDroppable<ColumnDropData>({
    id: tabDropId(state),
    type: COLUMN_DROP_TYPE,
    accept: TODO_DRAG_TYPE,
    data: { state },
  });

  return (
    <button
      ref={ref}
      id={tabId(state)}
      type="button"
      role="tab"
      aria-selected={selected}
      aria-controls={columnPanelId(state)}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      className={cn(
        "flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-control px-2 text-small transition-colors duration-120",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
        selected
          ? "bg-surface font-medium text-foreground shadow-sheet"
          : "text-foreground-muted hover:text-foreground",
        isDropTarget && "bg-interactive-wash text-foreground",
      )}
    >
      <span className="truncate">{COLUMN_META[state].label}</span>
      <span className="shrink-0 text-caption text-foreground-subtle">
        {count}
      </span>
    </button>
  );
}
