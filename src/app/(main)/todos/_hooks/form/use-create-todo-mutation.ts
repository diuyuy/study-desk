"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTodo } from "../../_apis/todo.api";
import { todoQueryKeys } from "../todo-query-keys";

/** 생성 위치(position)는 서버가 정하므로 생성 후 목록을 다시 불러온다. */
export function useCreateTodoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTodo,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: todoQueryKeys.all }),
  });
}
