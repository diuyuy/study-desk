"use client";

import type { GetTodosResponseDto } from "@/shared/schemas/todos";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { moveTodo, type MoveTodoParams } from "../../_apis/todo.api";
import { todoQueryKeys } from "../todo-query-keys";

type MoveTodoVariables = {
  id: string;
  dto: MoveTodoParams;
};

type TodosData = GetTodosResponseDto["data"];

/** 드래그 앤 드롭 결과를 즉시 반영(낙관적 업데이트)하고, 실패하면 이전 목록으로 되돌린다. */
export function useMoveTodoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: MoveTodoVariables) => moveTodo(id, dto),
    onMutate: async ({ id, dto }) => {
      await queryClient.cancelQueries({ queryKey: todoQueryKeys.list() });

      const previousTodos = queryClient.getQueryData<TodosData>(
        todoQueryKeys.list(),
      );

      queryClient.setQueryData<TodosData>(
        todoQueryKeys.list(),
        (data) =>
          data && {
            ...data,
            items: data.items.map((todo) =>
              todo.id === id
                ? { ...todo, state: dto.state, position: dto.position }
                : todo,
            ),
          },
      );

      return { previousTodos };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousTodos) {
        queryClient.setQueryData(todoQueryKeys.list(), context.previousTodos);
      }
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: todoQueryKeys.list() }),
  });
}
