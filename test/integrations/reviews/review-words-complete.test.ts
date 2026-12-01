import { user } from "@/db/schemas/auth-schema";
import { words } from "@/db/schemas/schemas";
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

const postWordComplete = (id: string) =>
  app.request(`/reviews/words/${id}/complete`, { method: "POST" });

const PAST = new Date("2026-01-01T00:00:00.000Z");

const insertWord = async ({
  userId = testUser.id,
  lastReviewedAt = null,
}: { userId?: string; lastReviewedAt?: Date | null } = {}) => {
  const [word] = await testDB
    .insert(words)
    .values({
      userId,
      term: "apple",
      meaning: "사과",
      lastReviewedAt,
      createdAt: PAST,
      updatedAt: PAST,
    })
    .returning();
  return word!;
};

const selectWord = async (id: string) => {
  const [word] = await testDB.select().from(words).where(eq(words.id, id));
  return word!;
};

describe("POST /reviews/words/:id/complete", () => {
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

  it.each([
    ["한 번도 복습하지 않은 단어를", null],
    ["이미 복습한 적 있는 단어를", PAST],
  ])(
    "%s 복습 완료하면 200과 갱신된 lastReviewedAt 을 반환하고, updatedAt 은 변경하지 않는다",
    async (_, lastReviewedAt) => {
      const word = await insertWord({ lastReviewedAt });

      const res = await postWordComplete(word.id);

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toMatchObject({ success: true, data: { id: word.id } });

      const saved = await selectWord(word.id);
      expect(saved.lastReviewedAt).not.toBeNull();
      expect(saved.lastReviewedAt!.getTime()).toBeGreaterThan(PAST.getTime());
      expect(body.data.lastReviewedAt).toBe(saved.lastReviewedAt!.toISOString());
      expect(saved.updatedAt).toEqual(PAST);
    },
  );

  it("존재하지 않는 단어면 404를 반환한다", async () => {
    const res = await postWordComplete(crypto.randomUUID());

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "WORD_NOT_FOUND",
    });
  });

  it("다른 사용자의 단어면 404를 반환하고 lastReviewedAt 을 변경하지 않는다", async () => {
    const othersWord = await insertWord({ userId: otherUser.id });

    const res = await postWordComplete(othersWord.id);

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "WORD_NOT_FOUND",
    });
    expect((await selectWord(othersWord.id)).lastReviewedAt).toBeNull();
  });

  it("id 가 UUID 형식이 아니면 400을 반환한다", async () => {
    const res = await postWordComplete("invalid");

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
