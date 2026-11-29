"use client";

import { Button, toast } from "@/components/ui";
import { useMemo, useState } from "react";
import { useCreateTodoMutation } from "../_hooks/use-create-todo-mutation";
import { useDeleteCompletedTodosMutation } from "../_hooks/use-delete-completed-todos-mutation";
import { useDeleteTodoMutation } from "../_hooks/use-delete-todo-mutation";
import { useMoveTodoMutation } from "../_hooks/use-move-todo-mutation";
import { useTodosQuery } from "../_hooks/use-todos-query";
import { useUpdateTodoMutation } from "../_hooks/use-update-todo-mutation";
import type { Todo, TodoInput, TodoState } from "../_lib/todo-types";
import { COLUMN_META, groupTodos, sendTodoTo } from "../_lib/todo-utils";
import { ClearCompletedModal } from "./clear-completed-modal";
import { DeleteTodoModal } from "./delete-todo-modal";
import { KanbanBoard } from "./kanban-board";
import { TodoFormModal } from "./todo-form-modal";
import { TodosHeader } from "./todos-header";
import { TodosSkeleton } from "./todos-skeleton";

type FormState = {
  open: boolean;
  todo: Todo | null;
  state: TodoState;
  session: number;
};

/**
 * 할 일 페이지의 클라이언트 루트.
 * 목록은 서버에서 조회해 state 별 컬럼으로 묶고, CRUD·이동은 mutation 으로 처리한다.
 * 이동(드래그·메뉴)은 낙관적 업데이트로 즉시 반영된다.
 */
export function TodosView() {
  const todosQuery = useTodosQuery();
  const createMutation = useCreateTodoMutation();
  const updateMutation = useUpdateTodoMutation();
  const moveMutation = useMoveTodoMutation();
  const deleteMutation = useDeleteTodoMutation();
  const clearMutation = useDeleteCompletedTodosMutation();

  const [form, setForm] = useState<FormState>({
    open: false,
    todo: null,
    state: "TODO",
    session: 0,
  });
  const [deleteTarget, setDeleteTarget] = useState<Todo | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  // 모바일 탭 뷰에서 보고 있는 컬럼. 헤더의 "할 일 추가" 도 이 컬럼에 추가한다.
  // (md 이상에서는 탭이 숨겨져 바뀔 일이 없으므로 기본값 TODO 에 추가된다)
  const [activeTab, setActiveTab] = useState<TodoState>("TODO");

  const data = todosQuery.data;
  const columns = useMemo(() => groupTodos(data?.items ?? []), [data]);

  const openCreate = (state: TodoState) =>
    setForm((f) => ({ open: true, todo: null, state, session: f.session + 1 }));
  const openEdit = (todo: Todo) =>
    setForm((f) => ({
      open: true,
      todo,
      state: todo.state,
      session: f.session + 1,
    }));
  const closeForm = () => setForm((f) => ({ ...f, open: false }));

  const showError = (title: string) => (error: Error) =>
    toast.error(title, { description: error.message });

  const handleSubmit = (input: TodoInput) => {
    const editing = form.todo;

    if (editing) {
      updateMutation.mutate(
        { id: editing.id, dto: input },
        {
          onSuccess: () => {
            toast.success("할 일을 수정했어요");
            closeForm();
          },
          onError: showError("할 일을 수정하지 못했어요"),
        },
      );
      return;
    }

    createMutation.mutate(
      { ...input, state: form.state },
      {
        onSuccess: (created) => {
          toast.success("할 일을 추가했어요", { description: created.title });
          closeForm();
        },
        onError: showError("할 일을 추가하지 못했어요"),
      },
    );
  };

  const moveTo = (todo: Todo) =>
    moveMutation.mutate(
      { id: todo.id, dto: { state: todo.state, position: todo.position } },
      { onError: showError("할 일을 옮기지 못했어요") },
    );

  const handleSendTo = (todo: Todo, state: TodoState) => {
    const moved = sendTodoTo(columns, todo.id, state);
    if (!moved) return;
    moveTo(moved);
    toast(`${COLUMN_META[state].label}(으)로 옮겼어요`, {
      description: todo.title,
    });
  };

  const handleDelete = (todo: Todo) => {
    deleteMutation.mutate(todo.id, {
      onSuccess: () => {
        setDeleteTarget(null);
        toast("할 일을 삭제했어요", { description: todo.title });
      },
      onError: showError("할 일을 삭제하지 못했어요"),
    });
  };

  const handleClearCompleted = () => {
    clearMutation.mutate(undefined, {
      onSuccess: ({ deletedCount }) => {
        setClearOpen(false);
        toast(`완료 항목 ${deletedCount}개를 비웠어요`);
      },
      onError: showError("완료 항목을 비우지 못했어요"),
    });
  };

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

  const total = todosQuery.data.items.length;

  return (
    <div className="flex h-full flex-col gap-6">
      <TodosHeader
        total={total}
        completed={columns.COMPLETE.length}
        onCreate={() => openCreate(activeTab)}
      />

      <KanbanBoard
        columns={columns}
        onMove={moveTo}
        activeTab={activeTab}
        onActiveTabChange={setActiveTab}
        onAdd={openCreate}
        onEdit={openEdit}
        onDelete={setDeleteTarget}
        onSendTo={handleSendTo}
        onClearCompleted={() => setClearOpen(true)}
      />

      <TodoFormModal
        key={`form-${form.session}`}
        open={form.open}
        todo={form.todo}
        state={form.state}
        pending={createMutation.isPending || updateMutation.isPending}
        onClose={closeForm}
        onSubmit={handleSubmit}
      />

      <DeleteTodoModal
        todo={deleteTarget}
        pending={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <ClearCompletedModal
        open={clearOpen}
        count={columns.COMPLETE.length}
        pending={clearMutation.isPending}
        onClose={() => setClearOpen(false)}
        onConfirm={handleClearCompleted}
      />
    </div>
  );
}
