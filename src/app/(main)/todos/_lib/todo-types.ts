import type { TodoDto } from "@/shared/schemas/todos";

export type Todo = TodoDto;
export type TodoState = Todo["state"];
export type TodoInput = Pick<Todo, "title" | "description">;

/** DB 의 todo_state enum 과 같은 값. 컬럼 순서로도 쓴다. */
export const TODO_STATES = [
  "TODO",
  "PROGRESS",
  "COMPLETE",
] as const satisfies readonly TodoState[];
