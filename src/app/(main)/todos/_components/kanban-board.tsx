"use client";

import { DragDropProvider } from "@dnd-kit/react";
import { type Dispatch, type SetStateAction, useRef } from "react";
import { commitMove, moveTodo, type TodoColumns } from "../_lib/todo-utils";
import { KanbanColumn } from "./kanban-column";
import { TODO_STATES, type Todo, type TodoState } from "./mock-todos";

type KanbanBoardProps = {
  columns: TodoColumns;
  setColumns: Dispatch<SetStateAction<TodoColumns>>;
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
 * 레이아웃: md 미만은 가로 스크롤 보드, md 이상은 3열 그리드.
 */
export function KanbanBoard({
  columns,
  setColumns,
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
      <div className="-mx-4 flex min-h-0 flex-1 snap-x snap-proximity gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
        {TODO_STATES.map((state) => (
          <KanbanColumn
            key={state}
            state={state}
            todos={columns[state]}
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
