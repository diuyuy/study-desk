import { user } from "@/db/schemas/auth-schema";
import { wordReviewStates, words } from "@/db/schemas/schemas";
import wordRoute from "@/server/features/words/word.route";
import { inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "get-words-test-user",
  email: "get-words-test@example.com",
});
const otherUser = createTestUser({
  id: "get-words-other-user",
  email: "get-words-other@example.com",
});
const userIds = [testUser.id, otherUser.id];

const app = createTestApp(wordRoute, "/words", { user: testUser });

const getWords = (query = "") => app.request(`/words${query}`);

const day = (n: number) => new Date(Date.UTC(2024, 0, n));

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY);

type WordSeed = {
  term: string;
  meaning?: string;
  tags?: string[];
  createdAt: Date;
  updatedAt: Date;
  lastReviewedAt?: Date | null;
  intervalDays?: number;
  easeFactor?: number;
};

/** 복습 시각은 word_review_states 에 저장되므로, 값이 있으면 상태 행도 함께 만든다. */
const insertWords = async (userId: string, seeds: WordSeed[]) => {
  const inserted = await testDB
    .insert(words)
    .values(
      seeds.map(({ term, meaning = "뜻", tags, createdAt, updatedAt }) => ({
        term,
        meaning,
        tags,
        createdAt,
        updatedAt,
        userId,
      })),
    )
    .returning({ id: words.id });

  const states = seeds.flatMap(
    ({ lastReviewedAt, intervalDays = 1, easeFactor }, i) =>
      lastReviewedAt
        ? [
            {
              wordId: inserted[i]!.id,
              userId,
              intervalDays,
              easeFactor,
              lastReviewedAt,
            },
          ]
        : [],
  );
  if (states.length) await testDB.insert(wordReviewStates).values(states);
};

/** 응답 items 의 term 목록 */
const termsOf = async (res: Response) =>
  ((await res.json()).data.items as { term: string }[]).map(({ term }) => term);

describe("GET /words", () => {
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

  it("쿼리가 없으면 본인 단어만 최근 생성순으로 기본 페이지 정보와 함께 반환한다", async () => {
    await insertWords(testUser.id, [
      { term: "apple", createdAt: day(1), updatedAt: day(1) },
      { term: "banana", createdAt: day(3), updatedAt: day(3) },
      { term: "cherry", createdAt: day(2), updatedAt: day(2) },
    ]);
    await insertWords(otherUser.id, [
      { term: "other", createdAt: day(4), updatedAt: day(4) },
    ]);

    const res = await getWords();

    expect(res.status).toBe(200);

    const { data } = await res.json();
    expect(data.items.map(({ term }: { term: string }) => term)).toEqual([
      "banana",
      "cherry",
      "apple",
    ]);
    expect(data).toMatchObject({
      totalCount: 3,
      matchedCount: 3,
      pageInfo: { page: 1, limit: 24, totalPages: 1 },
    });
  });

  it("q 로 단어 또는 뜻을 대소문자 구분 없이 검색하고, totalCount 는 전체 단어 수를 유지한다", async () => {
    await insertWords(testUser.id, [
      { term: "Apple", meaning: "사과", createdAt: day(1), updatedAt: day(1) },
      {
        term: "pineapple",
        meaning: "파인애플",
        createdAt: day(2),
        updatedAt: day(2),
      },
      { term: "grape", meaning: "포도", createdAt: day(3), updatedAt: day(3) },
      {
        term: "berry",
        meaning: "작은 사과 같은 열매",
        createdAt: day(4),
        updatedAt: day(4),
      },
    ]);

    const res = await getWords(`?q=${encodeURIComponent("apple")}`);
    const res2 = await getWords(`?q=${encodeURIComponent("사과")}`);

    expect(res.status).toBe(200);

    const { data } = await res.json();
    expect(data.items.map(({ term }: { term: string }) => term)).toEqual([
      "pineapple",
      "Apple",
    ]);
    expect(data).toMatchObject({ totalCount: 4, matchedCount: 2 });
    expect(await termsOf(res2)).toEqual(["berry", "Apple"]);
  });

  it("q 의 %, _ 는 와일드카드가 아닌 문자 그대로 검색한다", async () => {
    await insertWords(testUser.id, [
      { term: "100%", createdAt: day(1), updatedAt: day(1) },
      { term: "1000", createdAt: day(2), updatedAt: day(2) },
    ]);

    const res = await getWords(`?q=${encodeURIComponent("0%")}`);

    expect(await termsOf(res)).toEqual(["100%"]);
  });

  it("tag 를 여러 개 보내면 그중 하나라도 가진 단어를 반환한다", async () => {
    await insertWords(testUser.id, [
      { term: "apple", tags: ["과일"], createdAt: day(1), updatedAt: day(1) },
      { term: "run", tags: ["동사"], createdAt: day(2), updatedAt: day(2) },
      { term: "red", tags: ["색"], createdAt: day(3), updatedAt: day(3) },
      { term: "none", createdAt: day(4), updatedAt: day(4) },
    ]);

    const single = await getWords(`?tag=${encodeURIComponent("과일")}`);
    const multiple = await getWords(
      `?tag=${encodeURIComponent("과일")}&tag=${encodeURIComponent("동사")}`,
    );

    expect(await termsOf(single)).toEqual(["apple"]);
    expect(await termsOf(multiple)).toEqual(["run", "apple"]);
  });

  it.each([
    ["alpha 는 단어 알파벳순", "alpha", ["apple", "banana", "cherry"]],
    ["updated 는 최근 수정순", "updated", ["apple", "cherry", "banana"]],
    [
      "review 는 복습하지 않은 단어 먼저, 그다음 오래전에 복습한 순",
      "review",
      ["cherry", "banana", "apple"],
    ],
  ])("sort=%s 으로 정렬한다", async (_, sort, expected) => {
    await insertWords(testUser.id, [
      {
        term: "banana",
        createdAt: day(1),
        updatedAt: day(1),
        lastReviewedAt: day(5),
      },
      {
        term: "cherry",
        createdAt: day(2),
        updatedAt: day(2),
        lastReviewedAt: null,
      },
      {
        term: "apple",
        createdAt: day(3),
        updatedAt: day(3),
        lastReviewedAt: day(6),
      },
    ]);

    const res = await getWords(`?sort=${sort}`);

    expect(res.status).toBe(200);
    expect(await termsOf(res)).toEqual(expected);
  });

  describe("sort=recommended", () => {
    it("경과 일수 / 권장 간격(priority)이 큰 순으로 정렬하고, 새 단어는 priority 1 로 취급한다", async () => {
      const base = { createdAt: day(1), updatedAt: day(1) };
      await insertWords(testUser.id, [
        // priority = 1 / 10 = 0.1
        {
          ...base,
          term: "not-yet",
          lastReviewedAt: daysAgo(1),
          intervalDays: 10,
        },
        // priority = 1
        { ...base, term: "new" },
        // 더 오래전에 복습했지만 간격이 길어 priority = 20 / 10 = 2
        {
          ...base,
          term: "overdue",
          lastReviewedAt: daysAgo(20),
          intervalDays: 10,
        },
        // priority = 10 / 2 = 5
        {
          ...base,
          term: "much-overdue",
          lastReviewedAt: daysAgo(10),
          intervalDays: 2,
        },
      ]);

      const res = await getWords("?sort=recommended");

      expect(res.status).toBe(200);
      expect(await termsOf(res)).toEqual([
        "much-overdue",
        "overdue",
        "new",
        "not-yet",
      ]);
    });

    it("priority 가 같으면 ease factor 가 낮은 순, 그다음 먼저 추가한 순으로 정렬한다", async () => {
      const reviewed = { lastReviewedAt: daysAgo(4), intervalDays: 2 };
      await insertWords(testUser.id, [
        { term: "new-late", createdAt: day(4), updatedAt: day(4) },
        { term: "new-early", createdAt: day(3), updatedAt: day(3) },
        {
          ...reviewed,
          term: "easy",
          easeFactor: 2.8,
          createdAt: day(1),
          updatedAt: day(1),
        },
        {
          ...reviewed,
          term: "hard",
          easeFactor: 1.5,
          createdAt: day(2),
          updatedAt: day(2),
        },
      ]);

      const res = await getWords("?sort=recommended");

      expect(res.status).toBe(200);
      expect(await termsOf(res)).toEqual([
        "hard",
        "easy",
        "new-early",
        "new-late",
      ]);
    });
  });

  it("page, limit 에 맞는 단어와 페이지 정보를 반환한다", async () => {
    await insertWords(
      testUser.id,
      Array.from({ length: 5 }, (_, i) => ({
        term: `word-${i}`,
        createdAt: day(i + 1),
        updatedAt: day(i + 1),
      })),
    );

    const res = await getWords("?page=2&limit=2");

    expect(res.status).toBe(200);

    const { data } = await res.json();
    expect(data.items.map(({ term }: { term: string }) => term)).toEqual([
      "word-2",
      "word-1",
    ]);
    expect(data).toMatchObject({
      totalCount: 5,
      matchedCount: 5,
      pageInfo: { page: 2, limit: 2, totalPages: 3 },
    });
  });

  it.each([
    ["sort 가 허용되지 않은 값인 경우", "?sort=unknown"],
    ["page 가 1보다 작은 경우", "?page=0"],
    ["limit 이 100을 초과하는 경우", "?limit=101"],
  ])("%s 400을 반환한다", async (_, query) => {
    const res = await getWords(query);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
