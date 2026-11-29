import type {
  CreateTodoRequestSchema,
  CreateTodoResponseDto,
  DeleteCompletedTodosResponseDto,
  DeleteTodoResponseDto,
  GetTodosResponseDto,
  MoveTodoRequestSchema,
  MoveTodoResponseDto,
  UpdateTodoRequestSchema,
  UpdateTodoResponseDto,
} from "@/shared/schemas/todos";
import { request } from "@/lib/api-request";
import type z from "zod";

export { ApiError } from "@/lib/api-request";

const TODOS_API_URL = "/api/todos";

// 요청 값은 서버에서 기본값/정규화가 적용되기 전의 입력 타입을 사용한다.
export type CreateTodoParams = z.input<typeof CreateTodoRequestSchema>;
export type UpdateTodoParams = z.input<typeof UpdateTodoRequestSchema>;
export type MoveTodoParams = z.input<typeof MoveTodoRequestSchema>;

export const getTodos = () => request<GetTodosResponseDto>(TODOS_API_URL);

export const createTodo = (dto: CreateTodoParams) =>
  request<CreateTodoResponseDto>(TODOS_API_URL, {
    method: "POST",
    body: JSON.stringify(dto),
  });

export const updateTodo = (id: string, dto: UpdateTodoParams) =>
  request<UpdateTodoResponseDto>(`${TODOS_API_URL}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });

export const moveTodo = (id: string, dto: MoveTodoParams) =>
  request<MoveTodoResponseDto>(`${TODOS_API_URL}/${id}/move`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });

export const deleteCompletedTodos = () =>
  request<DeleteCompletedTodosResponseDto>(`${TODOS_API_URL}/completed`, {
    method: "DELETE",
  });

export const deleteTodo = (id: string) =>
  request<DeleteTodoResponseDto>(`${TODOS_API_URL}/${id}`, {
    method: "DELETE",
  });
