import { user } from "@/db/schemas/auth-schema";
import { todos } from "@/db/schemas/schemas";
import todoRoute from "@/server/features/todos/todo.route";
import { eq, inArray } from "drizzle-orm";
import { generateKeyBetween } from "fractional-indexing";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "move-todo-test-user",
  email: "move-todo-test@example.com",
});

const otherUser = createTestUser({
  id: "move-todo-other-user",
  email: "move-todo-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(todoRoute, "/todos", { user: testUser });

const moveTodo = (id: string, body: unknown) =>
  app.request(`/todos/${id}/move`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const insertTodo = async (
  values: Pick<typeof todos.$inferInsert, "userId"> &
    Partial<typeof todos.$inferInsert>,
) => {
  const [todo] = await testDB
    .insert(todos)
    .values({
      title: "할 일",
      description: "설명",
      state: "TODO",
      position: "a0",
      // updatedAt 갱신 여부를 확인할 수 있도록 과거 시각으로 둔다.
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      ...values,
    })
    .returning();
  return todo;
};

const selectTodo = async (id: string) => {
  const [todo] = await testDB.select().from(todos).where(eq(todos.id, id));
  return todo;
};

describe("PATCH /todos/:id/move", () => {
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

  it("다른 상태 컬럼으로 이동하면 200과 변경된 상태·위치를 반환하고, 제목과 설명은 유지한 채 updatedAt 을 갱신한다", async () => {
    const todo = await insertTodo({ userId: testUser.id });

    const res = await moveTodo(todo.id, { state: "PROGRESS", position: "a5" });

    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      id: todo.id,
      state: "PROGRESS",
      position: "a5",
      updatedAt: expect.any(String),
    });
    expect(new Date(body.data.updatedAt).getTime()).toBeGreaterThan(
      todo.updatedAt.getTime(),
    );

    expect(await selectTodo(todo.id)).toMatchObject({
      title: "할 일",
      description: "설명",
      state: "PROGRESS",
      position: "a5",
    });
  });

  it("두 할 일 사이의 위치로 이동하면 목록 조회 시 해당 순서로 정렬된다", async () => {
    const first = await insertTodo({
      userId: testUser.id,
      title: "첫 번째",
      state: "PROGRESS",
      position: "a0",
    });
    const second = await insertTodo({
      userId: testUser.id,
      title: "두 번째",
      state: "PROGRESS",
      position: "a1",
    });
    const moving = await insertTodo({
      userId: testUser.id,
      title: "이동할 할 일",
      state: "TODO",
    });

    const res = await moveTodo(moving.id, {
      state: "PROGRESS",
      position: generateKeyBetween(first.position, second.position),
    });

    expect(res.status).toBe(200);

    const listRes = await app.request("/todos");
    const { data } = await listRes.json();
    const progressIds = data.items
      .filter((item: { state: string }) => item.state === "PROGRESS")
      .map((item: { id: string }) => item.id);
    expect(progressIds).toEqual([first.id, moving.id, second.id]);
  });

  it.each([
    ["존재하지 않는 경우", async () => crypto.randomUUID()],
    [
      "다른 사용자의 할 일인 경우",
      async () => (await insertTodo({ userId: otherUser.id })).id,
    ],
  ])("할 일이 %s 404를 반환하고 이동하지 않는다", async (_, getTodoId) => {
    const todoId = await getTodoId();

    const res = await moveTodo(todoId, { state: "PROGRESS", position: "a5" });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "TODO_ITEM_NOT_FOUND",
    });

    const saved = await selectTodo(todoId);
    if (saved) {
      expect(saved).toMatchObject({ state: "TODO", position: "a0" });
    }
  });

  it.each([
    ["state 가 누락된 경우", { position: "a5" }],
    ["state 가 허용되지 않은 값인 경우", { state: "DONE", position: "a5" }],
    ["position 이 누락된 경우", { state: "PROGRESS" }],
    [
      "position 에 영숫자 이외의 문자가 포함된 경우",
      { state: "PROGRESS", position: "a-5" },
    ],
    [
      "position 이 유효한 정렬 키가 아닌 경우",
      { state: "PROGRESS", position: "a" },
    ],
  ])("%s 400을 반환하고 이동하지 않는다", async (_, body) => {
    const todo = await insertTodo({ userId: testUser.id });

    const res = await moveTodo(todo.id, body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
    expect(await selectTodo(todo.id)).toMatchObject({
      state: "TODO",
      position: "a0",
    });
  });
});
