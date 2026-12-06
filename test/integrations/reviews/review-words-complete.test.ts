import { user } from "@/db/schemas/auth-schema";
import {
  wordReviewLogs,
  wordReviewStates,
  words,
} from "@/db/schemas/schemas";
import reviewRoute from "@/server/features/reviews/review.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "review-words-complete-test-user",
  email: "review-words-complete-test@example.com",
});

const otherUser = createTestUser({
  id: "review-words-complete-other-user",
  email: "review-words-complete-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(reviewRoute, "/reviews", { user: testUser });

const postWordComplete = (id: string, body: unknown = { grade: "GOOD" }) =>
  app.request(`/reviews/words/${id}/complete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const PAST = new Date("2026-01-01T00:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY);

const insertWord = async ({
  userId = testUser.id,
}: { userId?: string } = {}) => {
  const [word] = await testDB
    .insert(words)
    .values({
      userId,
      term: "apple",
      meaning: "사과",
      createdAt: PAST,
      updatedAt: PAST,
    })
    .returning();
  return word!;
};

const insertState = (
  wordId: string,
  state: Partial<typeof wordReviewStates.$inferInsert> = {},
) =>
  testDB.insert(wordReviewStates).values({
    wordId,
    userId: testUser.id,
    ...state,
  });

const selectWord = async (id: string) => {
  const [word] = await testDB.select().from(words).where(eq(words.id, id));
  return word!;
};

const selectState = async (wordId: string) => {
  const [state] = await testDB
    .select()
    .from(wordReviewStates)
    .where(eq(wordReviewStates.wordId, wordId));
  return state ?? null;
};

const selectLogs = (wordId: string) =>
  testDB
    .select()
    .from(wordReviewLogs)
    .where(eq(wordReviewLogs.wordId, wordId));

describe("POST /reviews/words/:id/complete", () => {
  beforeAll(async () => {
    await testDB.delete(user).where(inArray(user.id, userIds));
    await testDB.insert(user).values([testUser, otherUser]);
  });

  afterEach(async () => {
    // 복습 상태·로그는 단어 삭제 시 cascade 로 함께 삭제된다.
    await testDB.delete(words).where(inArray(words.userId, userIds));
  });

  afterAll(async () => {
    // words 는 user 삭제 시 cascade 로 함께 삭제된다.
    await testDB.delete(user).where(inArray(user.id, userIds));
    await closeTestDB();
  });

  it("처음 복습하는 단어면 복습 상태를 만들고 로그를 남기며, 단어의 updatedAt 은 변경하지 않는다", async () => {
    const word = await insertWord();

    const res = await postWordComplete(word.id, { grade: "GOOD" });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({
      success: true,
      data: {
        id: word.id,
        grade: "GOOD",
        easeFactor: 2.5,
        intervalDays: 1,
        repetitions: 1,
        lapses: 0,
        reviewCount: 1,
      },
    });

    const state = await selectState(word.id);
    expect(state).toMatchObject({
      userId: testUser.id,
      easeFactor: 2.5,
      intervalDays: 1,
      repetitions: 1,
      lapses: 0,
      reviewCount: 1,
      lastGrade: "GOOD",
    });
    expect(body.data.lastReviewedAt).toBe(state!.lastReviewedAt!.toISOString());

    const logs = await selectLogs(word.id);
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      userId: testUser.id,
      grade: "GOOD",
      easeFactorBefore: 2.5,
      easeFactorAfter: 2.5,
      intervalDaysBefore: 0,
      intervalDaysAfter: 1,
      elapsedDays: null,
    });
    expect(logs[0]!.reviewedAt).toEqual(state!.lastReviewedAt);

    expect((await selectWord(word.id)).updatedAt).toEqual(PAST);
  });

  it("기억에 성공하면 SM-2 에 따라 간격을 늘리고 상태를 갱신한다", async () => {
    const word = await insertWord();
    const lastReviewedAt = daysAgo(6);
    await insertState(word.id, {
      easeFactor: 2.5,
      intervalDays: 6,
      repetitions: 2,
      reviewCount: 2,
      lastGrade: "GOOD",
      lastReviewedAt,
    });

    const res = await postWordComplete(word.id, { grade: "GOOD" });

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      data: { intervalDays: 15, repetitions: 3, reviewCount: 3, lapses: 0 },
    });

    const state = await selectState(word.id);
    expect(state).toMatchObject({
      easeFactor: 2.5,
      intervalDays: 15,
      repetitions: 3,
      reviewCount: 3,
      lastGrade: "GOOD",
    });
    expect(state!.lastReviewedAt!.getTime()).toBeGreaterThan(
      lastReviewedAt.getTime(),
    );

    const [log] = await selectLogs(word.id);
    expect(log).toMatchObject({
      intervalDaysBefore: 6,
      intervalDaysAfter: 15,
    });
    expect(log!.elapsedDays).toBeCloseTo(6, 2);
  });

  it("AGAIN 이면 연속 성공 횟수를 초기화하고 간격을 1일로 줄이며 lapses 를 늘린다", async () => {
    const word = await insertWord();
    await insertState(word.id, {
      easeFactor: 2.5,
      intervalDays: 15,
      repetitions: 3,
      lapses: 1,
      reviewCount: 3,
      lastReviewedAt: daysAgo(15),
    });

    const res = await postWordComplete(word.id, { grade: "AGAIN" });

    expect(res.status).toBe(200);
    const state = await selectState(word.id);
    expect(state).toMatchObject({
      intervalDays: 1,
      repetitions: 0,
      lapses: 2,
      reviewCount: 4,
      lastGrade: "AGAIN",
    });
    expect(state!.easeFactor).toBeCloseTo(1.96, 5);
  });

  it("권장 간격보다 일찍 복습하면 간격을 줄이지 않는다", async () => {
    const word = await insertWord();
    await insertState(word.id, {
      easeFactor: 2.5,
      intervalDays: 10,
      repetitions: 3,
      lastReviewedAt: daysAgo(2),
    });

    const res = await postWordComplete(word.id, { grade: "GOOD" });

    expect(res.status).toBe(200);
    expect(await selectState(word.id)).toMatchObject({
      intervalDays: 10,
      repetitions: 4,
    });
  });

  it("존재하지 않는 단어면 404를 반환한다", async () => {
    const res = await postWordComplete(crypto.randomUUID());

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "WORD_NOT_FOUND",
    });
  });

  it("다른 사용자의 단어면 404를 반환하고 복습 상태·로그를 만들지 않는다", async () => {
    const othersWord = await insertWord({ userId: otherUser.id });

    const res = await postWordComplete(othersWord.id);

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "WORD_NOT_FOUND",
    });
    expect(await selectState(othersWord.id)).toBeNull();
    expect(await selectLogs(othersWord.id)).toHaveLength(0);
  });

  it.each([
    ["id 가 UUID 형식이 아닌 경우", "invalid", { grade: "GOOD" }],
    ["grade 가 누락된 경우", crypto.randomUUID(), {}],
    ["grade 가 허용되지 않은 값인 경우", crypto.randomUUID(), { grade: "PERFECT" }],
  ])("%s 400을 반환한다", async (_, id, body) => {
    const res = await postWordComplete(id, body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
