"use client";

import { toast } from "@/components/ui";
import { useState } from "react";
import type { Todo } from "../../_lib/todo-types";
import { useDeleteTodoMutation } from "./use-delete-todo-mutation";

/** 할 일 하나를 삭제하는 확인 모달의 상태와 삭제 처리. */
export function useTodoDelete() {
  const deleteMutation = useDeleteTodoMutation();
  const [target, setTarget] = useState<Todo | null>(null);

  function request(todo: Todo) {
    setTarget(todo);
  }

  function cancel() {
    setTarget(null);
  }

  function confirm(todo: Todo) {
    deleteMutation.mutate(todo.id, {
      onSuccess: () => {
        cancel();
        toast("할 일을 삭제했어요", { description: todo.title });
      },
      onError: (error) =>
        toast.error("할 일을 삭제하지 못했어요", {
          description: error.message,
        }),
    });
  }

  return {
    target,
    isPending: deleteMutation.isPending,
    request,
    cancel,
    confirm,
  };
}
