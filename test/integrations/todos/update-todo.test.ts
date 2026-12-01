import { user } from "@/db/schemas/auth-schema";
import { todos } from "@/db/schemas/schemas";
import todoRoute from "@/server/features/todos/todo.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "update-todo-test-user",
  email: "update-todo-test@example.com",
});

const otherUser = createTestUser({
  id: "update-todo-other-user",
  email: "update-todo-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(todoRoute, "/todos", { user: testUser });

const patchTodo = (id: string, body: unknown) =>
  app.request(`/todos/${id}`, {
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
      title: "기존 제목",
      description: "기존 설명",
      state: "PROGRESS",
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

describe("PATCH /todos/:id", () => {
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

  it("title 과 description 을 수정하면 200과 수정된 할 일을 반환하고, 앞뒤 공백을 제거해 저장하며 updatedAt 을 갱신한다", async () => {
    const todo = await insertTodo({ userId: testUser.id });

    const res = await patchTodo(todo.id, {
      title: "  새 제목  ",
      description: "  새 설명  ",
    });

    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      id: todo.id,
      title: "새 제목",
      description: "새 설명",
      state: "PROGRESS",
      position: "a0",
      createdAt: todo.createdAt.toISOString(),
      updatedAt: expect.any(String),
    });
    expect(new Date(body.data.updatedAt).getTime()).toBeGreaterThan(
      todo.updatedAt.getTime(),
    );

    expect(await selectTodo(todo.id)).toMatchObject({
      title: "새 제목",
      description: "새 설명",
    });
  });

  it("일부 필드만 전달하면 전달한 필드만 수정하고 나머지는 유지한다", async () => {
    const todo = await insertTodo({ userId: testUser.id });

    const res = await patchTodo(todo.id, { title: "제목만 수정" });

    expect(res.status).toBe(200);
    expect(await selectTodo(todo.id)).toMatchObject({
      title: "제목만 수정",
      description: "기존 설명",
      state: "PROGRESS",
      position: "a0",
    });
  });

  it.each([
    ["null 인 경우", null],
    ["공백뿐인 경우", "   "],
  ])("description 이 %s null 로 저장한다", async (_, description) => {
    const todo = await insertTodo({ userId: testUser.id });

    const res = await patchTodo(todo.id, { description });

    expect(res.status).toBe(200);
    expect((await res.json()).data.description).toBeNull();
    expect(await selectTodo(todo.id)).toMatchObject({
      title: "기존 제목",
      description: null,
    });
  });

  it.each([
    ["존재하지 않는 경우", async () => crypto.randomUUID()],
    [
      "다른 사용자의 할 일인 경우",
      async () => (await insertTodo({ userId: otherUser.id })).id,
    ],
  ])("할 일이 %s 404를 반환하고 수정하지 않는다", async (_, getTodoId) => {
    const todoId = await getTodoId();

    const res = await patchTodo(todoId, { title: "새 제목" });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "TODO_ITEM_NOT_FOUND",
    });

    const saved = await selectTodo(todoId);
    if (saved) {
      expect(saved.title).toBe("기존 제목");
    }
  });

  it.each([
    ["수정할 항목이 없는 경우", "valid-id", {}],
    ["title 이 공백뿐인 경우", "valid-id", { title: "   " }],
    ["id 가 UUID 형식이 아닌 경우", "invalid-id", { title: "새 제목" }],
  ])("%s 400을 반환하고 수정하지 않는다", async (_, idType, body) => {
    const todo = await insertTodo({ userId: testUser.id });
    const id = idType === "valid-id" ? todo.id : "invalid-id";

    const res = await patchTodo(id, body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
    expect(await selectTodo(todo.id)).toMatchObject({
      title: "기존 제목",
      description: "기존 설명",
    });
  });
});
