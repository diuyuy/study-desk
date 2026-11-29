import { todos } from "@/db/schemas/schemas";
import type {
  CreateTodoRequestDto,
  MoveTodoRequestDto,
  TodoDto,
  UpdateTodoRequestDto,
} from "@/shared/schemas/todos";
import type { DBType } from "@/types/db-type";
import { and, asc, desc, eq, sql } from "drizzle-orm";

type Transaction = Parameters<Parameters<DBType["transaction"]>[0]>[0];

const todoFields = {
  id: todos.id,
  title: todos.title,
  description: todos.description,
  state: todos.state,
  position: todos.position,
  createdAt: todos.createdAt,
  updatedAt: todos.updatedAt,
};

// Match the bytewise ordering used by fractional-indexing.
const positionOrder = sql`${todos.position} collate "C"`;

export async function lockTodoColumn(
  db: Transaction,
  userId: string,
  state: TodoDto["state"],
) {
  await db.execute(sql`
    select pg_advisory_xact_lock(hashtextextended(${`todos:${state}:${userId}`}, 0))
  `);
}

export function selectTodos(db: DBType, userId: string) {
  return db
    .select(todoFields)
    .from(todos)
    .where(eq(todos.userId, userId))
    .orderBy(asc(todos.state), asc(positionOrder), asc(todos.id));
}

export async function selectLastTodoPosition(
  db: Transaction,
  userId: string,
  state: TodoDto["state"],
) {
  const [last] = await db
    .select({ position: todos.position })
    .from(todos)
    .where(and(eq(todos.userId, userId), eq(todos.state, state)))
    .orderBy(desc(positionOrder))
    .limit(1);

  return last?.position ?? null;
}

export async function insertTodo(
  db: Transaction,
  userId: string,
  dto: CreateTodoRequestDto,
  position: string,
) {
  const [todo] = await db
    .insert(todos)
    .values({ ...dto, userId, position })
    .returning(todoFields);

  return todo ?? null;
}

export async function updateTodo(
  db: DBType,
  userId: string,
  id: string,
  dto: UpdateTodoRequestDto,
) {
  const [todo] = await db
    .update(todos)
    .set(dto)
    .where(and(eq(todos.userId, userId), eq(todos.id, id)))
    .returning(todoFields);

  return todo ?? null;
}

export async function updateTodoPosition(
  db: DBType,
  userId: string,
  id: string,
  dto: MoveTodoRequestDto,
) {
  const [todo] = await db
    .update(todos)
    .set(dto)
    .where(and(eq(todos.userId, userId), eq(todos.id, id)))
    .returning({
      id: todos.id,
      state: todos.state,
      position: todos.position,
      updatedAt: todos.updatedAt,
    });

  return todo ?? null;
}

export async function deleteTodo(db: DBType, userId: string, id: string) {
  const [todo] = await db
    .delete(todos)
    .where(and(eq(todos.userId, userId), eq(todos.id, id)))
    .returning({ id: todos.id });

  return todo ?? null;
}

export async function deleteCompletedTodos(db: DBType, userId: string) {
  const result = await db
    .delete(todos)
    .where(and(eq(todos.userId, userId), eq(todos.state, "COMPLETE")));

  return result.rowCount ?? 0;
}
