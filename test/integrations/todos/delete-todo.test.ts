import { user } from "@/db/schemas/auth-schema";
import { todos } from "@/db/schemas/schemas";
import todoRoute from "@/server/features/todos/todo.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "delete-todo-test-user",
  email: "delete-todo-test@example.com",
});

const otherUser = createTestUser({
  id: "delete-todo-other-user",
  email: "delete-todo-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(todoRoute, "/todos", { user: testUser });

const deleteTodo = (id: string) =>
  app.request(`/todos/${id}`, { method: "DELETE" });

const insertTodo = async (
  values: Pick<typeof todos.$inferInsert, "userId"> &
    Partial<typeof todos.$inferInsert>,
) => {
  const [todo] = await testDB
    .insert(todos)
    .values({ title: "할 일", state: "TODO", position: "a0", ...values })
    .returning();
  return todo;
};

const selectTodo = async (id: string) => {
  const [todo] = await testDB.select().from(todos).where(eq(todos.id, id));
  return todo;
};

describe("DELETE /todos/:id", () => {
  beforeAll(async () => {
    await testDB.delete(user).where(inArray(user.id, userIds));
    await testDB.insert(user).values([testUser, otherUser]);
  });

  afterEach(async () => {
    await testDB.delete(todos).where(inArray(todos.userId, userIds));
  });

  afterAll(async () => {
    // todos 는 user 삭제 시 cascade 로 함께 삭제된다.
    await testDB.delete(user).where(inArray(user.id, userIds));
    await closeTestDB();
  });

  it("내 할 일을 삭제하면 200과 삭제된 할 일의 id 를 반환하고, 다른 할 일은 유지한다", async () => {
    const target = await insertTodo({ userId: testUser.id });
    const remaining = await insertTodo({ userId: testUser.id, position: "a1" });

    const res = await deleteTodo(target.id);

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      data: { id: target.id },
    });
    expect(await selectTodo(target.id)).toBeUndefined();
    expect(await selectTodo(remaining.id)).toBeDefined();
  });

  it("존재하지 않는 할 일이면 404를 반환한다", async () => {
    const res = await deleteTodo(crypto.randomUUID());

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "TODO_ITEM_NOT_FOUND",
    });
  });

  it("다른 사용자의 할 일이면 404를 반환하고 삭제하지 않는다", async () => {
    const othersTodo = await insertTodo({ userId: otherUser.id });

    const res = await deleteTodo(othersTodo.id);

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "TODO_ITEM_NOT_FOUND",
    });
    expect(await selectTodo(othersTodo.id)).toBeDefined();
  });

  it("id 가 UUID 형식이 아니면 400을 반환한다", async () => {
    const res = await deleteTodo("invalid-id");

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
