import { user } from "@/db/schemas/auth-schema";
import { todos } from "@/db/schemas/schemas";
import todoRoute from "@/server/features/todos/todo.route";
import { inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "delete-completed-todos-test-user",
  email: "delete-completed-todos-test@example.com",
});

const otherUser = createTestUser({
  id: "delete-completed-todos-other-user",
  email: "delete-completed-todos-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(todoRoute, "/todos", { user: testUser });

const deleteCompletedTodos = () =>
  app.request("/todos/completed", { method: "DELETE" });

const insertTodo = async (
  values: Pick<typeof todos.$inferInsert, "userId" | "state"> &
    Partial<typeof todos.$inferInsert>,
) => {
  const [todo] = await testDB
    .insert(todos)
    .values({ title: "할 일", position: "a0", ...values })
    .returning();
  return todo;
};

const selectTodoIds = async () =>
  (
    await testDB
      .select({ id: todos.id })
      .from(todos)
      .where(inArray(todos.userId, userIds))
  ).map(({ id }) => id);

describe("DELETE /todos/completed", () => {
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

  it("내 완료 상태 할 일만 모두 삭제하고 200과 삭제된 개수를 반환하며, 다른 상태나 다른 사용자의 할 일은 유지한다", async () => {
    await insertTodo({ userId: testUser.id, state: "COMPLETE", position: "a0" });
    await insertTodo({ userId: testUser.id, state: "COMPLETE", position: "a1" });
    const todo = await insertTodo({ userId: testUser.id, state: "TODO" });
    const progress = await insertTodo({
      userId: testUser.id,
      state: "PROGRESS",
    });
    const othersCompleted = await insertTodo({
      userId: otherUser.id,
      state: "COMPLETE",
    });

    const res = await deleteCompletedTodos();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      data: { deletedCount: 2 },
    });

    const remainingIds = await selectTodoIds();
    expect(remainingIds).toHaveLength(3);
    expect(remainingIds).toEqual(
      expect.arrayContaining([todo.id, progress.id, othersCompleted.id]),
    );
  });

  it("완료 상태 할 일이 없으면 200과 함께 deletedCount 0을 반환하고 아무것도 삭제하지 않는다", async () => {
    await insertTodo({ userId: testUser.id, state: "TODO" });

    const res = await deleteCompletedTodos();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      data: { deletedCount: 0 },
    });
    expect(await selectTodoIds()).toHaveLength(1);
  });
});
