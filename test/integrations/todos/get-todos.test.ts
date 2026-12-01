import { user } from "@/db/schemas/auth-schema";
import { todos } from "@/db/schemas/schemas";
import todoRoute from "@/server/features/todos/todo.route";
import { inArray } from "drizzle-orm";
import { generateKeyBetween } from "fractional-indexing";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "get-todos-test-user",
  email: "get-todos-test@example.com",
});

const otherUser = createTestUser({
  id: "get-todos-other-user",
  email: "get-todos-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(todoRoute, "/todos", { user: testUser });

const getTodos = () => app.request("/todos");

const insertTodo = async (
  values: Pick<typeof todos.$inferInsert, "userId" | "title" | "state"> &
    Partial<typeof todos.$inferInsert>,
) => {
  const [todo] = await testDB
    .insert(todos)
    .values({ position: "a0", ...values })
    .returning();
  return todo;
};

describe("GET /todos", () => {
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

  it("할 일이 없으면 200과 빈 목록을 반환한다", async () => {
    const res = await getTodos();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      data: { items: [] },
    });
  });

  it("내 할 일만 반환하며, userId 를 제외한 할 일 정보를 포함한다", async () => {
    const todo = await insertTodo({
      userId: testUser.id,
      title: "내 할 일",
      description: "설명",
      state: "PROGRESS",
    });
    await insertTodo({ userId: otherUser.id, title: "남의 할 일", state: "TODO" });

    const res = await getTodos();

    expect(res.status).toBe(200);

    const { data } = await res.json();
    expect(data.items).toEqual([
      {
        id: todo.id,
        title: "내 할 일",
        description: "설명",
        state: "PROGRESS",
        position: "a0",
        createdAt: todo.createdAt.toISOString(),
        updatedAt: todo.updatedAt.toISOString(),
      },
    ]);
  });

  it("할 일을 상태(TODO → PROGRESS → COMPLETE) 순으로, 같은 상태 안에서는 정렬 키(position) 순으로 정렬해 반환한다", async () => {
    // 대문자로 시작하는 정렬 키는 바이트 순서상 소문자로 시작하는 키보다 앞선다.
    const beforeFirst = generateKeyBetween(null, "a0");
    const between = generateKeyBetween("a0", "a1");

    // 정렬 결과를 확인할 수 있도록 기대 순서와 다르게 삽입한다.
    const complete = await insertTodo({
      userId: testUser.id,
      title: "완료",
      state: "COMPLETE",
    });
    const todoLast = await insertTodo({
      userId: testUser.id,
      title: "TODO 3",
      state: "TODO",
      position: "a1",
    });
    const progress = await insertTodo({
      userId: testUser.id,
      title: "진행 중",
      state: "PROGRESS",
    });
    const todoMiddle = await insertTodo({
      userId: testUser.id,
      title: "TODO 2",
      state: "TODO",
      position: between,
    });
    const todoFirst = await insertTodo({
      userId: testUser.id,
      title: "TODO 1",
      state: "TODO",
      position: beforeFirst,
    });
    const todoSecond = await insertTodo({
      userId: testUser.id,
      title: "TODO 1.5",
      state: "TODO",
      position: "a0",
    });

    const res = await getTodos();

    expect(res.status).toBe(200);

    const { data } = await res.json();
    expect(data.items.map((item: { id: string }) => item.id)).toEqual([
      todoFirst.id,
      todoSecond.id,
      todoMiddle.id,
      todoLast.id,
      progress.id,
      complete.id,
    ]);
  });
});
