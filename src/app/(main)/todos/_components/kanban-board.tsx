"use client";

import { DragDropProvider } from "@dnd-kit/react";
import { type Dispatch, type SetStateAction, useRef } from "react";
import {
  columnStateOf,
  commitMove,
  moveTodo,
  tabDropId,
  type TodoColumns,
} from "../_lib/todo-utils";
import { KanbanColumn } from "./kanban-column";
import { KanbanTabs } from "./kanban-tabs";
import { TODO_STATES, type Todo, type TodoState } from "./mock-todos";

type KanbanBoardProps = {
  columns: TodoColumns;
  setColumns: Dispatch<SetStateAction<TodoColumns>>;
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
 * 드래그 중에는 React 상태로 카드 위치를 옮기고(dragover), 놓을 때 position 을 확정한다(dragend).
 * DOM 순서는 항상 React 가 그리도록 dragover 의 기본 동작(OptimisticSortingPlugin 의 DOM 재배치)은 막는다.
 *
 * 레이아웃: md 미만은 탭으로 컬럼을 하나씩 보여주고, md 이상은 3열 그리드.
 */
export function KanbanBoard({
  columns,
  setColumns,
  activeTab,
  onActiveTabChange,
  onAdd,
  onEdit,
  onDelete,
  onSendTo,
  onClearCompleted,
}: KanbanBoardProps) {
  // 취소(Esc) 시 되돌릴 드래그 시작 시점의 상태
  const snapshot = useRef<TodoColumns | null>(null);

  return (
    <DragDropProvider
      onDragStart={() => {
        snapshot.current = columns;
      }}
      onDragOver={(event) => {
        event.preventDefault();
        const { operation } = event;
        // 탭 위로 끌고 오면 그 탭을 열어서, 옮겨진 카드가 계속 보이게 한다.
        const { target } = operation;
        const tabState = target && columnStateOf(target);
        if (tabState && target.id === tabDropId(tabState)) {
          onActiveTabChange(tabState);
        }
        setColumns((prev) => moveTodo(prev, operation));
      }}
      onDragEnd={(event) => {
        const before = snapshot.current;
        snapshot.current = null;
        const id = event.operation.source?.id;
        if (!before || id === undefined) return;

        if (event.canceled) {
          setColumns(before);
          return;
        }
        // TODO: API 연동 시 moved 의 { state, position } 을 PATCH /api/todos/:id/move 로 보낸다.
        setColumns((prev) => commitMove(prev, before, id).columns);
      }}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3 md:grid md:grid-cols-3 md:gap-4">
        <KanbanTabs
          columns={columns}
          active={activeTab}
          onChange={onActiveTabChange}
        />
        {TODO_STATES.map((state) => (
          <KanbanColumn
            key={state}
            state={state}
            todos={columns[state]}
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
