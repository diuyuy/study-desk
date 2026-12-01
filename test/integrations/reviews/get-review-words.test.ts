import { user } from "@/db/schemas/auth-schema";
import { words } from "@/db/schemas/schemas";
import reviewRoute from "@/server/features/reviews/review.route";
import { inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "get-review-words-test-user",
  email: "get-review-words-test@example.com",
});

const otherUser = createTestUser({
  id: "get-review-words-other-user",
  email: "get-review-words-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(reviewRoute, "/reviews", { user: testUser });

const getReviewWords = (query: Record<string, string>) =>
  app.request(`/reviews/words?${new URLSearchParams(query)}`);

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY);

const insertWord = async ({
  userId = testUser.id,
  term = "apple",
  meaning = "사과",
  inBasket = false,
  createdAt = daysAgo(100),
  lastReviewedAt = null,
}: {
  userId?: string;
  term?: string;
  meaning?: string;
  inBasket?: boolean;
  createdAt?: Date;
  lastReviewedAt?: Date | null;
} = {}) => {
  const [word] = await testDB
    .insert(words)
    .values({
      userId,
      term,
      meaning,
      inBasket,
      createdAt,
      updatedAt: createdAt,
      lastReviewedAt,
    })
    .returning();
  return word!;
};

const responseIds = async (res: Response) => {
  const body = await res.json();
  return (body.data.items as { id: string }[]).map((item) => item.id);
};

describe("GET /reviews/words", () => {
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

  describe("source=oldest", () => {
    it("복습하지 않은 단어를 먼저, 그다음 마지막 복습일이 오래된 순으로 limit 개수만큼 반환한다", async () => {
      const reviewedOld = await insertWord({ lastReviewedAt: daysAgo(10) });
      await insertWord({ lastReviewedAt: daysAgo(1) });
      const neverNewer = await insertWord({ createdAt: daysAgo(5) });
      const neverOlder = await insertWord({ createdAt: daysAgo(50) });
      await insertWord({ userId: otherUser.id });

      const res = await getReviewWords({ source: "oldest", limit: "3" });

      expect(res.status).toBe(200);
      expect(await responseIds(res)).toEqual([
        neverOlder.id,
        neverNewer.id,
        reviewedOld.id,
      ]);
    });

    it("단어의 복습 목록 정보를 반환한다", async () => {
      const createdAt = daysAgo(30);
      const lastReviewedAt = daysAgo(3);
      const word = await insertWord({
        term: "banana",
        meaning: "바나나",
        inBasket: true,
        createdAt,
        lastReviewedAt,
      });

      const res = await getReviewWords({ source: "oldest" });

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({
        success: true,
        data: {
          items: [
            {
              id: word.id,
              term: "banana",
              meaning: "바나나",
              inBasket: true,
              createdAt: createdAt.toISOString(),
              lastReviewedAt: lastReviewedAt.toISOString(),
            },
          ],
        },
      });
    });
  });

  describe("source=preset", () => {
    it("preset=week 이면 이번 주에 생성된 단어만 반환한다", async () => {
      const thisWeek = await insertWord({ createdAt: new Date() });
      await insertWord({ createdAt: daysAgo(8) });

      const res = await getReviewWords({
        source: "preset",
        preset: "week",
        timezone: "Asia/Seoul",
      });

      expect(res.status).toBe(200);
      expect(await responseIds(res)).toEqual([thisWeek.id]);
    });

    it("preset=never 이면 한 번도 복습하지 않은 단어만 반환한다", async () => {
      const never = await insertWord();
      await insertWord({ lastReviewedAt: daysAgo(1) });

      const res = await getReviewWords({ source: "preset", preset: "never" });

      expect(res.status).toBe(200);
      expect(await responseIds(res)).toEqual([never.id]);
    });

    it("preset=month 이면 마지막 복습일이 한 달 이상 지난 단어만 반환한다", async () => {
      const old = await insertWord({ lastReviewedAt: daysAgo(40) });
      await insertWord({ lastReviewedAt: daysAgo(10) });
      await insertWord();

      const res = await getReviewWords({ source: "preset", preset: "month" });

      expect(res.status).toBe(200);
      expect(await responseIds(res)).toEqual([old.id]);
    });
  });

  it("source=basket 이면 바구니에 담긴 본인의 단어만 반환한다", async () => {
    const inBasket = await insertWord({ inBasket: true });
    await insertWord();
    await insertWord({ userId: otherUser.id, inBasket: true });

    const res = await getReviewWords({ source: "basket" });

    expect(res.status).toBe(200);
    expect(await responseIds(res)).toEqual([inBasket.id]);
  });

  it.each([
    ["source 가 누락된 경우", {}],
    ["source 가 허용되지 않은 값인 경우", { source: "unknown" }],
    ["limit 이 50을 초과하는 경우", { source: "oldest", limit: "51" }],
    ["preset 이 누락된 경우", { source: "preset" }],
    [
      "preset=week 에서 timezone 이 유효하지 않은 경우",
      { source: "preset", preset: "week", timezone: "Invalid/Zone" },
    ],
  ])("%s 400을 반환한다", async (_, query) => {
    const res = await getReviewWords(query);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
