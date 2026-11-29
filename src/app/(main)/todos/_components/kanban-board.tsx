"use client";

import { DragDropProvider } from "@dnd-kit/react";
import { useRef, useState } from "react";
import { TODO_STATES, type Todo, type TodoState } from "../_lib/todo-types";
import {
  columnStateOf,
  commitMove,
  moveTodo,
  tabDropId,
  type TodoColumns,
} from "../_lib/todo-utils";
import { KanbanColumn } from "./kanban-column";
import { KanbanTabs } from "./kanban-tabs";

type KanbanBoardProps = {
  /** 서버(쿼리 캐시) 기준 컬럼 */
  columns: TodoColumns;
  /** 드롭으로 자리가 바뀐 카드 하나. 새 state·position 이 반영돼 있다. */
  onMove: (todo: Todo) => void;
  /** 모바일 탭 뷰에서 보여줄 컬럼 */
  activeTab: TodoState;
  onActiveTabChange: (state: TodoState) => void;
  onAdd: (state: TodoState) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
  onSendTo: (todo: Todo, state: TodoState) => void;
  onClearCompleted: () => void;
};

/**
 * 드래그로 옮긴 로컬 배치.
 * - dragging 동안에는 항상 이 배치를 보여준다.
 * - 드롭 후에는 캐시(columns)가 낙관적 업데이트로 바뀔 때까지만 보여준다.
 *   base 는 드래그 시작 시점의 columns 라서, columns 가 바뀌면 자연히 캐시 기준으로 돌아간다.
 */
type DragOverride = {
  columns: TodoColumns;
  base: TodoColumns;
  dragging: boolean;
};

/**
 * 드래그 중에는 로컬 상태로 카드 위치를 옮기고(dragover), 놓을 때 position 을 확정해 onMove 로 알린다(dragend).
 * DOM 순서는 항상 React 가 그리도록 dragover 의 기본 동작(OptimisticSortingPlugin 의 DOM 재배치)은 막는다.
 *
 * 레이아웃: md 미만은 탭으로 컬럼을 하나씩 보여주고, md 이상은 3열 그리드.
 */
export function KanbanBoard({
  columns,
  onMove,
  activeTab,
  onActiveTabChange,
  onAdd,
  onEdit,
  onDelete,
  onSendTo,
  onClearCompleted,
}: KanbanBoardProps) {
  const [override, setOverride] = useState<DragOverride | null>(null);
  // 이벤트 핸들러에서 최신 드래그 배치를 동기적으로 읽기 위한 사본
  const drag = useRef<{ columns: TodoColumns; base: TodoColumns } | null>(null);

  const visibleColumns =
    override && (override.dragging || override.base === columns)
      ? override.columns
      : columns;

  return (
    <DragDropProvider
      onDragStart={() => {
        drag.current = { columns, base: columns };
        setOverride({ columns, base: columns, dragging: true });
      }}
      onDragOver={(event) => {
        event.preventDefault();
        const current = drag.current;
        if (!current) return;
        const { operation } = event;
        // 탭 위로 끌고 오면 그 탭을 열어서, 옮겨진 카드가 계속 보이게 한다.
        const { target } = operation;
        const tabState = target && columnStateOf(target);
        if (tabState && target.id === tabDropId(tabState)) {
          onActiveTabChange(tabState);
        }
        const next = moveTodo(current.columns, operation);
        if (next === current.columns) return;
        current.columns = next;
        setOverride((prev) => prev && { ...prev, columns: next });
      }}
      onDragEnd={(event) => {
        const current = drag.current;
        drag.current = null;
        const id = event.operation.source?.id;
        if (!current || id === undefined || event.canceled) {
          setOverride(null);
          return;
        }

        const { columns: committed, moved } = commitMove(
          current.columns,
          current.base,
          id,
        );
        if (!moved) {
          setOverride(null);
          return;
        }

        setOverride({
          columns: committed,
          base: current.base,
          dragging: false,
        });
        onMove(moved);
      }}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3 md:grid md:grid-cols-3 md:gap-4">
        <KanbanTabs
          columns={visibleColumns}
          active={activeTab}
          onChange={onActiveTabChange}
        />
        {TODO_STATES.map((state) => (
          <KanbanColumn
            key={state}
            state={state}
            todos={visibleColumns[state]}
            active={state === activeTab}
            onAdd={onAdd}
            onEdit={onEdit}
            onDelete={onDelete}
            onSendTo={onSendTo}
            onClear={state === "COMPLETE" ? onClearCompleted : undefined}
          />
        ))}
      </div>
    </DragDropProvider>
  );
}
