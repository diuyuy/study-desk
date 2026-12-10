"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteTodo } from "../../_apis/todo.api";
import { todoQueryKeys } from "../todo-query-keys";

export function useDeleteTodoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTodo,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: todoQueryKeys.all }),
  });
}
