"use client";

import { toast } from "@/components/ui";
import type { Todo, TodoState } from "../../_lib/todo-types";
import {
  COLUMN_META,
  sendTodoTo,
  type TodoColumns,
} from "../../_lib/todo-utils";
import { useMoveTodoMutation } from "./use-move-todo-mutation";

/**
 * 할 일 이동(드래그 앤 드롭·메뉴의 "보내기").
 * mutation 이 낙관적 업데이트를 하므로 화면에는 즉시 반영된다.
 */
export function useTodoMove(columns: TodoColumns) {
  const moveMutation = useMoveTodoMutation();

  /** 새 state·position 이 반영된 todo 를 서버에 저장한다. */
  function move(todo: Todo, onSuccess?: () => void) {
    moveMutation.mutate(
      { id: todo.id, dto: { state: todo.state, position: todo.position } },
      {
        onSuccess,
        onError: (error) =>
          toast.error("할 일을 옮기지 못했어요", {
            description: error.message,
          }),
      },
    );
  }

  /** 대상 컬럼의 맨 끝으로 보낸다. */
  function sendTo(todo: Todo, state: TodoState) {
    const moved = sendTodoTo(columns, todo.id, state);
    if (!moved) return;

    move(moved, () =>
      toast(`${COLUMN_META[state].label}(으)로 옮겼어요`, {
        description: todo.title,
      }),
    );
  }

  return { move, sendTo };
}
