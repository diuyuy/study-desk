import { user } from "@/db/schemas/auth-schema";
import { words } from "@/db/schemas/schemas";
import wordRoute from "@/server/features/words/word.route";
import { inArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "bulk-delete-words-test-user",
  email: "bulk-delete-words-test@example.com",
});
const otherUser = createTestUser({
  id: "bulk-delete-words-other-user",
  email: "bulk-delete-words-other@example.com",
});
const userIds = [testUser.id, otherUser.id];

const app = createTestApp(wordRoute, "/words", { user: testUser });

const bulkDeleteWords = (body: unknown) =>
  app.request("/words/bulk-delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const insertWords = async (userId: string, count: number) => {
  const inserted = await testDB
    .insert(words)
    .values(
      Array.from({ length: count }, (_, i) => ({
        userId,
        term: `word-${i}`,
        meaning: "뜻",
      })),
    )
    .returning({ id: words.id });

  return inserted.map(({ id }) => id);
};

const selectExistingIds = async (ids: string[]) => {
  const rows = await testDB
    .select({ id: words.id })
    .from(words)
    .where(inArray(words.id, ids));

  return rows.map(({ id }) => id);
};

describe("POST /words/bulk-delete", () => {
  beforeAll(async () => {
    await testDB.delete(user).where(inArray(user.id, userIds));
    await testDB.insert(user).values([testUser, otherUser]);
  });

  afterEach(async () => {
    await testDB.delete(words).where(inArray(words.userId, userIds));
  });

  afterAll(async () => {
    // words 는 user 삭제 시 cascade 로 함께 삭제된다.
    await testDB.delete(user).where(inArray(user.id, userIds));
    await closeTestDB();
  });

  it("요청한 본인 단어들을 삭제하고 삭제된 id 목록을 반환하며, 요청하지 않은 단어는 유지된다", async () => {
    const [first, second, remaining] = await insertWords(testUser.id, 3);

    const res = await bulkDeleteWords({ ids: [first, second] });

    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.ids).toHaveLength(2);
    expect(body.data.ids).toEqual(expect.arrayContaining([first, second]));
    expect(await selectExistingIds([first!, second!, remaining!])).toEqual([
      remaining,
    ]);
  });

  it("다른 사용자의 단어나 존재하지 않는 id 는 무시하고 실제로 삭제된 본인 단어 id 만 반환한다", async () => {
    const [mine] = await insertWords(testUser.id, 1);
    const [others] = await insertWords(otherUser.id, 1);

    const res = await bulkDeleteWords({ ids: [mine, others, randomUUID()] });

    expect(res.status).toBe(200);
    expect((await res.json()).data.ids).toEqual([mine]);
    expect(await selectExistingIds([mine!, others!])).toEqual([others]);
  });

  it("중복된 id 를 보내도 한 번만 삭제된 것으로 반환한다", async () => {
    const [mine] = await insertWords(testUser.id, 1);

    const res = await bulkDeleteWords({ ids: [mine, mine] });

    expect(res.status).toBe(200);
    expect((await res.json()).data.ids).toEqual([mine]);
  });

  it.each([
    ["ids 가 빈 배열인 경우", { ids: [] }],
    [
      "ids 가 100개를 초과하는 경우",
      { ids: Array.from({ length: 101 }, () => randomUUID()) },
    ],
    ["UUID 형식이 아닌 id 가 포함된 경우", { ids: ["not-a-uuid"] }],
  ])("%s 400을 반환한다", async (_, body) => {
    const res = await bulkDeleteWords(body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
