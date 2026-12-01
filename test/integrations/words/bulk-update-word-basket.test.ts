import { user } from "@/db/schemas/auth-schema";
import { words } from "@/db/schemas/schemas";
import wordRoute from "@/server/features/words/word.route";
import { inArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "bulk-update-word-basket-test-user",
  email: "bulk-update-word-basket-test@example.com",
});
const otherUser = createTestUser({
  id: "bulk-update-word-basket-other-user",
  email: "bulk-update-word-basket-other@example.com",
});
const userIds = [testUser.id, otherUser.id];

const INITIAL_UPDATED_AT = new Date("2024-01-01T00:00:00.000Z");

const app = createTestApp(wordRoute, "/words", { user: testUser });

const patchBasket = (body: unknown) =>
  app.request("/words/basket", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const insertWords = async (userId: string, count: number, inBasket = false) => {
  const inserted = await testDB
    .insert(words)
    .values(
      Array.from({ length: count }, (_, i) => ({
        userId,
        term: `word-${i}`,
        meaning: "뜻",
        inBasket,
        updatedAt: INITIAL_UPDATED_AT,
      })),
    )
    .returning({ id: words.id });

  return inserted.map(({ id }) => id);
};

/** id 별 inBasket 값을 반환한다. */
const selectBasketStates = async (ids: string[]) => {
  const rows = await testDB
    .select({ id: words.id, inBasket: words.inBasket })
    .from(words)
    .where(inArray(words.id, ids));

  return Object.fromEntries(rows.map(({ id, inBasket }) => [id, inBasket]));
};

describe("PATCH /words/basket", () => {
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

  it("요청한 본인 단어들을 단어장에 담고 변경된 id 목록과 적용된 값을 반환하며, updatedAt 은 변경하지 않는다", async () => {
    const [first, second, untouched] = await insertWords(testUser.id, 3);

    const res = await patchBasket({ ids: [first, second], inBasket: true });

    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.inBasket).toBe(true);
    expect(body.data.ids).toHaveLength(2);
    expect(body.data.ids).toEqual(expect.arrayContaining([first, second]));

    expect(await selectBasketStates([first!, second!, untouched!])).toEqual({
      [first!]: true,
      [second!]: true,
      [untouched!]: false,
    });

    const rows = await testDB
      .select({ updatedAt: words.updatedAt })
      .from(words)
      .where(inArray(words.id, [first!, second!]));
    for (const { updatedAt } of rows) {
      expect(updatedAt).toEqual(INITIAL_UPDATED_AT);
    }
  });

  it("inBasket 을 false 로 보내면 단어장에서 뺀다", async () => {
    const [word] = await insertWords(testUser.id, 1, true);

    const res = await patchBasket({ ids: [word], inBasket: false });

    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({ ids: [word], inBasket: false });
    expect(await selectBasketStates([word!])).toEqual({ [word!]: false });
  });

  it("다른 사용자의 단어나 존재하지 않는 id 는 무시하고 실제로 변경된 본인 단어 id 만 반환한다", async () => {
    const [mine] = await insertWords(testUser.id, 1);
    const [others] = await insertWords(otherUser.id, 1);

    const res = await patchBasket({
      ids: [mine, others, randomUUID()],
      inBasket: true,
    });

    expect(res.status).toBe(200);
    expect((await res.json()).data.ids).toEqual([mine]);
    expect(await selectBasketStates([mine!, others!])).toEqual({
      [mine!]: true,
      [others!]: false,
    });
  });

  it.each([
    ["inBasket 이 누락된 경우", { ids: [randomUUID()] }],
    ["ids 가 빈 배열인 경우", { ids: [], inBasket: true }],
    [
      "UUID 형식이 아닌 id 가 포함된 경우",
      { ids: ["not-a-uuid"], inBasket: true },
    ],
  ])("%s 400을 반환한다", async (_, body) => {
    const res = await patchBasket(body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
