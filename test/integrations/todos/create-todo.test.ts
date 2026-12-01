import { user } from "@/db/schemas/auth-schema";
import { todos } from "@/db/schemas/schemas";
import todoRoute from "@/server/features/todos/todo.route";
import { eq, inArray } from "drizzle-orm";
import { generateKeyBetween } from "fractional-indexing";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "create-todo-test-user",
  email: "create-todo-test@example.com",
});

const otherUser = createTestUser({
  id: "create-todo-other-user",
  email: "create-todo-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(todoRoute, "/todos", { user: testUser });

const postTodo = (body: unknown) =>
  app.request("/todos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const insertTodo = async (
  values: Pick<typeof todos.$inferInsert, "userId" | "state" | "position"> &
    Partial<typeof todos.$inferInsert>,
) => {
  const [todo] = await testDB
    .insert(todos)
    .values({ title: "기존 할 일", ...values })
    .returning();
  return todo;
};

const selectUserTodos = () =>
  testDB.select().from(todos).where(eq(todos.userId, testUser.id));

describe("POST /todos", () => {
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

  it("title 만 전달하면 201과 함께 TODO 상태, description 이 null 인 할 일을 생성하고 title 의 앞뒤 공백을 제거해 저장한다", async () => {
    const res = await postTodo({ title: "  영어 단어 외우기  " });

    expect(res.status).toBe(201);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      id: expect.any(String),
      title: "영어 단어 외우기",
      description: null,
      state: "TODO",
      position: generateKeyBetween(null, null),
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });

    const saved = await selectUserTodos();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      id: body.data.id,
      userId: testUser.id,
      title: "영어 단어 외우기",
      description: null,
      state: "TODO",
    });
  });

  it("state 와 description 을 지정하면 해당 값으로 생성하고, 공백뿐인 description 은 null 로 저장한다", async () => {
    const withDescription = await postTodo({
      title: "논문 읽기",
      description: "  2장까지  ",
      state: "PROGRESS",
    });
    const blankDescription = await postTodo({
      title: "정리하기",
      description: "   ",
      state: "COMPLETE",
    });

    expect(withDescription.status).toBe(201);
    expect((await withDescription.json()).data).toMatchObject({
      title: "논문 읽기",
      description: "2장까지",
      state: "PROGRESS",
    });

    expect(blankDescription.status).toBe(201);
    expect((await blankDescription.json()).data).toMatchObject({
      title: "정리하기",
      description: null,
      state: "COMPLETE",
    });
  });

  it("새 할 일은 같은 상태 컬럼의 마지막 위치에 추가되며, 다른 상태나 다른 사용자의 할 일은 위치에 영향을 주지 않는다", async () => {
    const first = generateKeyBetween(null, null);
    const last = generateKeyBetween(first, null);
    await insertTodo({ userId: testUser.id, state: "TODO", position: first });
    await insertTodo({ userId: testUser.id, state: "TODO", position: last });
    // 다른 컬럼/다른 사용자의 할 일은 더 뒤의 위치 값을 갖도록 둔다.
    await insertTodo({
      userId: testUser.id,
      state: "PROGRESS",
      position: "a5",
    });
    await insertTodo({
      userId: otherUser.id,
      state: "TODO",
      position: "a9",
    });

    const res = await postTodo({ title: "새 할 일", state: "TODO" });

    expect(res.status).toBe(201);

    const { data } = await res.json();
    expect(data.position).toBe(generateKeyBetween(last, null));
    expect(data.position > last).toBe(true);
  });

  it.each([
    ["title 이 누락된 경우", { state: "TODO" }],
    ["title 이 공백뿐인 경우", { title: "   " }],
    ["state 가 허용되지 않은 값인 경우", { title: "할 일", state: "DONE" }],
  ])("%s 400을 반환하고 할 일을 생성하지 않는다", async (_, body) => {
    const res = await postTodo(body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
    expect(await selectUserTodos()).toHaveLength(0);
  });
});
