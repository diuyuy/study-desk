import { user } from "@/db/schemas/auth-schema";
import { words } from "@/db/schemas/schemas";
import wordRoute from "@/server/features/words/word.route";
import { eq, inArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "update-word-basket-test-user",
  email: "update-word-basket-test@example.com",
});
const otherUser = createTestUser({
  id: "update-word-basket-other-user",
  email: "update-word-basket-other@example.com",
});
const userIds = [testUser.id, otherUser.id];

const INITIAL_UPDATED_AT = new Date("2024-01-01T00:00:00.000Z");

const app = createTestApp(wordRoute, "/words", { user: testUser });

const patchWordBasket = (id: string, body: unknown) =>
  app.request(`/words/${id}/basket`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const insertWord = async (userId = testUser.id, inBasket = false) => {
  const [word] = await testDB
    .insert(words)
    .values({
      userId,
      term: "apple",
      meaning: "사과",
      inBasket,
      updatedAt: INITIAL_UPDATED_AT,
    })
    .returning();

  return word!;
};

const selectWord = async (id: string) => {
  const [word] = await testDB.select().from(words).where(eq(words.id, id));

  return word!;
};

describe("PATCH /words/:id/basket", () => {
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

  it("본인 단어를 단어장에 담으면 200과 id, 적용된 값을 반환하고 updatedAt 은 변경하지 않는다", async () => {
    const word = await insertWord();

    const res = await patchWordBasket(word.id, { inBasket: true });

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      data: { id: word.id, inBasket: true },
    });

    const saved = await selectWord(word.id);
    expect(saved.inBasket).toBe(true);
    expect(saved.updatedAt).toEqual(INITIAL_UPDATED_AT);
  });

  it("inBasket 을 false 로 보내면 단어장에서 뺀다", async () => {
    const word = await insertWord(testUser.id, true);

    const res = await patchWordBasket(word.id, { inBasket: false });

    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({ id: word.id, inBasket: false });
    expect((await selectWord(word.id)).inBasket).toBe(false);
  });

  it("다른 사용자의 단어를 변경하면 404를 반환하고 단어를 변경하지 않는다", async () => {
    const word = await insertWord(otherUser.id);

    const res = await patchWordBasket(word.id, { inBasket: true });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "WORD_NOT_FOUND",
    });
    expect((await selectWord(word.id)).inBasket).toBe(false);
  });

  it("존재하지 않는 단어를 변경하면 404를 반환한다", async () => {
    const res = await patchWordBasket(randomUUID(), { inBasket: true });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ code: "WORD_NOT_FOUND" });
  });

  it.each([
    ["inBasket 이 누락된 경우", randomUUID(), {}],
    ["inBasket 이 boolean 이 아닌 경우", randomUUID(), { inBasket: "true" }],
    ["id 가 UUID 형식이 아닌 경우", "not-a-uuid", { inBasket: true }],
  ])("%s 400을 반환한다", async (_, id, body) => {
    const res = await patchWordBasket(id, body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
