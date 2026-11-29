import { RESPONSE_STATUS } from "@/constants/response-status";
import type { todos } from "@/db/schemas/schemas";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import type {
  CreateTodoRequestDto,
  DeleteCompletedTodosResponseDto,
  DeleteTodoResponseDto,
  GetTodosResponseDto,
  MoveTodoRequestDto,
  MoveTodoResponseDto,
  TodoDto,
  UpdateTodoRequestDto,
} from "@/shared/schemas/todos";
import type { DBType } from "@/types/db-type";
import { generateKeyBetween } from "fractional-indexing";
import * as todoRepository from "../repositories/todo.repository";

function mapTodo({
  createdAt,
  updatedAt,
  ...todo
}: Omit<typeof todos.$inferSelect, "userId">): TodoDto {
  return {
    ...todo,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  };
}

function requireTodo<T>(todo: T | null): T {
  if (!todo) {
    throw new CommonHttpException(RESPONSE_STATUS.TODO_ITEM_NOT_FOUND);
  }

  return todo;
}

export async function getTodos(
  db: DBType,
  userId: string,
): Promise<GetTodosResponseDto["data"]> {
  const todos = await todoRepository.selectTodos(db, userId);
  return { items: todos.map(mapTodo) };
}

export async function createTodo(
  db: DBType,
  userId: string,
  dto: CreateTodoRequestDto,
): Promise<TodoDto> {
  return db.transaction(async (tx) => {
    await todoRepository.lockTodoColumn(tx, userId, dto.state);
    const lastPosition = await todoRepository.selectLastTodoPosition(
      tx,
      userId,
      dto.state,
    );
    const position = generateKeyBetween(lastPosition, null);
    const todo = await todoRepository.insertTodo(tx, userId, dto, position);

    if (!todo) {
      throw new CommonHttpException(RESPONSE_STATUS.INTERNAL_SERVER_ERROR);
    }

    return mapTodo(todo);
  });
}

export async function updateTodo(
  db: DBType,
  userId: string,
  id: string,
  dto: UpdateTodoRequestDto,
): Promise<TodoDto> {
  const todo = await todoRepository.updateTodo(db, userId, id, dto);
  return mapTodo(requireTodo(todo));
}

export async function moveTodo(
  db: DBType,
  userId: string,
  id: string,
  dto: MoveTodoRequestDto,
): Promise<MoveTodoResponseDto["data"]> {
  const result = await todoRepository.updateTodoPosition(db, userId, id, dto);
  const { updatedAt, ...todo } = requireTodo(result);
  return { ...todo, updatedAt: updatedAt.toISOString() };
}

export async function deleteTodo(
  db: DBType,
  userId: string,
  id: string,
): Promise<DeleteTodoResponseDto["data"]> {
  return requireTodo(await todoRepository.deleteTodo(db, userId, id));
}

export async function deleteCompletedTodos(
  db: DBType,
  userId: string,
): Promise<DeleteCompletedTodosResponseDto["data"]> {
  const deletedCount = await todoRepository.deleteCompletedTodos(db, userId);
  return { deletedCount };
}
