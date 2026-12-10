"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteCompletedTodos } from "../../_apis/todo.api";
import { todoQueryKeys } from "../todo-query-keys";

/** 완료(COMPLETE) 상태의 할 일을 일괄 삭제한 뒤 목록을 다시 불러온다. */
export function useDeleteCompletedTodosMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteCompletedTodos,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: todoQueryKeys.all }),
  });
}
