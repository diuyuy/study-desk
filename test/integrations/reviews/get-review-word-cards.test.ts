import { user } from "@/db/schemas/auth-schema";
import { wordReviewStates, words } from "@/db/schemas/schemas";
import reviewRoute from "@/server/features/reviews/review.route";
import { inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "get-review-word-cards-test-user",
  email: "get-review-word-cards-test@example.com",
});

const otherUser = createTestUser({
  id: "get-review-word-cards-other-user",
  email: "get-review-word-cards-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(reviewRoute, "/reviews", { user: testUser });

const getWordCards = (ids?: string) =>
  app.request(
    ids === undefined
      ? "/reviews/words/cards"
      : `/reviews/words/cards?${new URLSearchParams({ ids })}`,
  );

const CREATED_AT = new Date("2026-01-01T00:00:00.000Z");
const UPDATED_AT = new Date("2026-01-02T00:00:00.000Z");

const insertWord = async ({
  userId = testUser.id,
  term = "apple",
}: { userId?: string; term?: string } = {}) => {
  const [word] = await testDB
    .insert(words)
    .values({
      userId,
      term,
      meaning: `${term} 뜻`,
      createdAt: CREATED_AT,
      updatedAt: UPDATED_AT,
    })
    .returning();
  return word!;
};

const responseIds = async (res: Response) => {
  const body = await res.json();
  return (body.data.items as { id: string }[]).map((item) => item.id);
};

describe("GET /reviews/words/cards", () => {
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

  it("플래시카드에 필요한 단어 정보와 SM-2 복습 상태를 반환한다", async () => {
    const lastReviewedAt = new Date("2026-02-01T00:00:00.000Z");
    const [word] = await testDB
      .insert(words)
      .values({
        userId: testUser.id,
        term: "apple",
        pronunciation: "ˈæp.əl",
        meaning: "사과",
        note: "과일",
        tags: ["fruit"],
        inBasket: true,
        createdAt: CREATED_AT,
        updatedAt: UPDATED_AT,
      })
      .returning();
    await testDB.insert(wordReviewStates).values({
      wordId: word!.id,
      userId: testUser.id,
      easeFactor: 2.5,
      intervalDays: 6,
      repetitions: 2,
      lastReviewedAt,
    });

    const res = await getWordCards(word!.id);

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      data: {
        items: [
          {
            id: word!.id,
            term: "apple",
            pronunciation: "ˈæp.əl",
            meaning: "사과",
            note: "과일",
            tags: ["fruit"],
            inBasket: true,
            createdAt: CREATED_AT.toISOString(),
            updatedAt: UPDATED_AT.toISOString(),
            lastReviewedAt: lastReviewedAt.toISOString(),
            reviewState: { easeFactor: 2.5, intervalDays: 6, repetitions: 2 },
          },
        ],
      },
    });
  });

  it("복습한 적 없는 단어는 lastReviewedAt 과 reviewState 가 null 이다", async () => {
    const word = await insertWord();

    const res = await getWordCards(word.id);

    expect(res.status).toBe(200);
    const { data } = await res.json();
    expect(data.items).toEqual([
      expect.objectContaining({
        id: word.id,
        lastReviewedAt: null,
        reviewState: null,
      }),
    ]);
  });

  it("요청한 ids 순서대로 반환하고, 중복된 id 는 한 번만 반환한다", async () => {
    const first = await insertWord({ term: "first" });
    const second = await insertWord({ term: "second" });
    const third = await insertWord({ term: "third" });

    const res = await getWordCards(
      [third.id, first.id, third.id.toUpperCase(), second.id].join(","),
    );

    expect(res.status).toBe(200);
    expect(await responseIds(res)).toEqual([third.id, first.id, second.id]);
  });

  it("존재하지 않거나 다른 사용자의 단어 id 는 제외하고 반환한다", async () => {
    const mine = await insertWord();
    const others = await insertWord({ userId: otherUser.id });

    const res = await getWordCards(
      [others.id, crypto.randomUUID(), mine.id].join(","),
    );

    expect(res.status).toBe(200);
    expect(await responseIds(res)).toEqual([mine.id]);
  });

  it.each([
    ["ids 가 누락된 경우", undefined],
    ["ids 가 비어 있는 경우", ""],
    ["UUID 형식이 아닌 id 가 포함된 경우", `${crypto.randomUUID()},invalid`],
    [
      "id 가 100개를 초과하는 경우",
      Array.from({ length: 101 }, () => crypto.randomUUID()).join(","),
    ],
  ])("%s 400을 반환한다", async (_, ids) => {
    const res = await getWordCards(ids);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
