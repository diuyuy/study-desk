"use client";

import { toast } from "@/components/ui";
import { useState } from "react";
import {
  COLUMN_META,
  findTodo,
  groupTodos,
  lastPosition,
  sendTodoTo,
  type TodoColumns,
} from "../_lib/todo-utils";
import { ClearCompletedModal } from "./clear-completed-modal";
import { DeleteTodoModal } from "./delete-todo-modal";
import { KanbanBoard } from "./kanban-board";
import {
  MOCK_TODOS,
  type Todo,
  type TodoInput,
  type TodoState,
} from "./mock-todos";
import { TodoFormModal } from "./todo-form-modal";
import { TodosHeader } from "./todos-header";

type FormState = {
  open: boolean;
  todo: Todo | null;
  state: TodoState;
  session: number;
};

/** 되돌리기용: 지운 카드를 원래 position 그대로 다시 넣는다. */
function restore(columns: TodoColumns, todos: Todo[]): TodoColumns {
  const existing = Object.values(columns).flat();
  return groupTodos([...existing, ...todos]);
}

/**
 * 할 일 페이지의 클라이언트 루트.
 * 지금은 mock 배열을 로컬 상태로 들고 CRUD 를 흉내 낸다.
 * API 연동 시 columns 상태 → useQuery, 핸들러 → useMutation(낙관적 업데이트) 으로 바꾼다.
 */
export function TodosView() {
  const [columns, setColumns] = useState<TodoColumns>(() =>
    groupTodos(MOCK_TODOS),
  );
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

  const total =
    columns.TODO.length + columns.PROGRESS.length + columns.COMPLETE.length;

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

  const handleSubmit = (input: TodoInput) => {
    const now = new Date().toISOString();
    const editing = form.todo;

    if (editing) {
      setColumns((prev) => {
        const at = findTodo(prev, editing.id);
        if (!at) return prev;
        const list = prev[at.state];
        return {
          ...prev,
          [at.state]: list.with(at.index, {
            ...list[at.index],
            ...input,
            updatedAt: now,
          }),
        };
      });
      toast.success("할 일을 수정했어요");
    } else {
      const { state } = form;
      setColumns((prev) => ({
        ...prev,
        [state]: [
          ...prev[state],
          {
            ...input,
            id: crypto.randomUUID(),
            state,
            position: lastPosition(prev[state]),
            createdAt: now,
            updatedAt: now,
          },
        ],
      }));
      toast.success("할 일을 추가했어요", { description: input.title });
    }
    closeForm();
  };

  const handleSendTo = (todo: Todo, state: TodoState) => {
    setColumns((prev) => sendTodoTo(prev, todo.id, state));
    toast(`${COLUMN_META[state].label}(으)로 옮겼어요`, {
      description: todo.title,
    });
  };

  const handleDelete = (todo: Todo) => {
    setColumns((prev) => ({
      ...prev,
      [todo.state]: prev[todo.state].filter((t) => t.id !== todo.id),
    }));
    setDeleteTarget(null);
    toast("할 일을 삭제했어요", {
      description: todo.title,
      action: {
        label: "되돌리기",
        onClick: () => setColumns((prev) => restore(prev, [todo])),
      },
    });
  };

  const handleClearCompleted = () => {
    const removed = columns.COMPLETE;
    setColumns((prev) => ({ ...prev, COMPLETE: [] }));
    setClearOpen(false);
    toast(`완료 항목 ${removed.length}개를 비웠어요`, {
      action: {
        label: "되돌리기",
        onClick: () => setColumns((prev) => restore(prev, removed)),
      },
    });
  };

  return (
    <div className="flex h-full flex-col gap-6">
      <TodosHeader
        total={total}
        completed={columns.COMPLETE.length}
        onCreate={() => openCreate(activeTab)}
      />

      <KanbanBoard
        columns={columns}
        setColumns={setColumns}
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
        onClose={closeForm}
        onSubmit={handleSubmit}
      />

      <DeleteTodoModal
        todo={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <ClearCompletedModal
        open={clearOpen}
        count={columns.COMPLETE.length}
        onClose={() => setClearOpen(false)}
        onConfirm={handleClearCompleted}
      />
    </div>
  );
}
