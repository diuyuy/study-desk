"use client";

import { toast } from "@/components/ui";
import { useState } from "react";
import type { Todo, TodoInput, TodoState } from "../../_lib/todo-types";
import { useCreateTodoMutation } from "./use-create-todo-mutation";
import { useUpdateTodoMutation } from "./use-update-todo-mutation";

type FormState = {
  isOpen: boolean;
  todo: Todo | null;
  state: TodoState;
  session: number;
};

/**
 * 할 일 추가·수정 모달의 상태와 제출 처리.
 * session 은 모달을 열 때마다 증가해 폼을 새로 마운트하는 key 로 쓰인다.
 */
export function useTodoForm() {
  const createMutation = useCreateTodoMutation();
  const updateMutation = useUpdateTodoMutation();
  const [form, setForm] = useState<FormState>({
    isOpen: false,
    todo: null,
    state: "TODO",
    session: 0,
  });

  function openCreate(state: TodoState) {
    setForm((current) => ({
      isOpen: true,
      todo: null,
      state,
      session: current.session + 1,
    }));
  }

  function openEdit(todo: Todo) {
    setForm((current) => ({
      isOpen: true,
      todo,
      state: todo.state,
      session: current.session + 1,
    }));
  }

  function close() {
    setForm((current) => ({ ...current, isOpen: false }));
  }

  function submit(input: TodoInput) {
    const editing = form.todo;

    if (editing) {
      updateMutation.mutate(
        { id: editing.id, dto: input },
        {
          onSuccess: () => {
            toast.success("할 일을 수정했어요");
            close();
          },
          onError: (error) =>
            toast.error("할 일을 수정하지 못했어요", {
              description: error.message,
            }),
        },
      );
      return;
    }

    createMutation.mutate(
      { ...input, state: form.state },
      {
        onSuccess: (created) => {
          toast.success("할 일을 추가했어요", { description: created.title });
          close();
        },
        onError: (error) =>
          toast.error("할 일을 추가하지 못했어요", {
            description: error.message,
          }),
      },
    );
  }

  return {
    ...form,
    isPending: createMutation.isPending || updateMutation.isPending,
    openCreate,
    openEdit,
    close,
    submit,
  };
}
