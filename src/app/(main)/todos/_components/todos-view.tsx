"use client";

import { Button } from "@/components/ui";
import { useMemo, useState } from "react";
import { useClearCompleted } from "../_hooks/delete/use-clear-completed";
import { useTodoDelete } from "../_hooks/delete/use-todo-delete";
import { useTodoForm } from "../_hooks/form/use-todo-form";
import { useTodosQuery } from "../_hooks/list/use-todos-query";
import { useTodoMove } from "../_hooks/move/use-todo-move";
import type { TodoState } from "../_lib/todo-types";
import { groupTodos } from "../_lib/todo-utils";
import { ClearCompletedModal } from "./clear-completed-modal";
import { DeleteTodoModal } from "./delete-todo-modal";
import { KanbanBoard } from "./kanban-board";
import { TodoFormModal } from "./todo-form-modal";
import { TodosHeader } from "./todos-header";
import { TodosSkeleton } from "./todos-skeleton";

/**
 * 할 일 페이지의 클라이언트 루트.
 * 목록은 서버에서 조회해 state 별 컬럼으로 묶고, 추가·수정·이동·삭제 로직은
 * 기능별 훅(_hooks/form, move, delete)에 맡긴 채 화면 조립만 담당한다.
 */
export function TodosView() {
  const todosQuery = useTodosQuery();
  const data = todosQuery.data;
  const columns = useMemo(() => groupTodos(data?.items ?? []), [data]);

  // 모바일 탭 뷰에서 보고 있는 컬럼. 헤더의 "할 일 추가" 도 이 컬럼에 추가한다.
  // (md 이상에서는 탭이 숨겨져 바뀔 일이 없으므로 기본값 TODO 에 추가된다)
  const [activeTab, setActiveTab] = useState<TodoState>("TODO");

  const form = useTodoForm();
  const move = useTodoMove(columns);
  const todoDelete = useTodoDelete();
  const clearCompleted = useClearCompleted();

  if (todosQuery.isPending) return <TodosSkeleton />;

  if (todosQuery.isError) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-foreground-muted">할 일을 불러오지 못했어요.</p>
        <Button variant="secondary" onClick={() => todosQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-6">
      <TodosHeader
        total={todosQuery.data.items.length}
        completed={columns.COMPLETE.length}
        onCreate={() => form.openCreate(activeTab)}
      />

      <KanbanBoard
        columns={columns}
        onMove={move.move}
        activeTab={activeTab}
        onActiveTabChange={setActiveTab}
        onAdd={form.openCreate}
        onEdit={form.openEdit}
        onDelete={todoDelete.request}
        onSendTo={move.sendTo}
        onClearCompleted={clearCompleted.open}
      />

      <TodoFormModal
        key={`form-${form.session}`}
        open={form.isOpen}
        todo={form.todo}
        state={form.state}
        pending={form.isPending}
        onClose={form.close}
        onSubmit={form.submit}
      />

      <DeleteTodoModal
        todo={todoDelete.target}
        pending={todoDelete.isPending}
        onClose={todoDelete.cancel}
        onConfirm={todoDelete.confirm}
      />

      <ClearCompletedModal
        open={clearCompleted.isOpen}
        count={columns.COMPLETE.length}
        pending={clearCompleted.isPending}
        onClose={clearCompleted.close}
        onConfirm={clearCompleted.confirm}
      />
    </div>
  );
}
