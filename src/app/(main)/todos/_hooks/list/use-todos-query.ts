"use client";

import { useQuery } from "@tanstack/react-query";
import { getTodos } from "../../_apis/todo.api";
import { TODO_STALE_TIME, todoQueryKeys } from "../todo-query-keys";

export function useTodosQuery() {
  return useQuery({
    queryKey: todoQueryKeys.list(),
    queryFn: getTodos,
    staleTime: TODO_STALE_TIME,
  });
}
