"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateTodo, type UpdateTodoParams } from "../../_apis/todo.api";
import { todoQueryKeys } from "../todo-query-keys";

type UpdateTodoVariables = {
  id: string;
  dto: UpdateTodoParams;
};

export function useUpdateTodoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: UpdateTodoVariables) => updateTodo(id, dto),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: todoQueryKeys.all }),
  });
}
