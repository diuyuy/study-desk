import { user } from "@/db/schemas/auth-schema";
import { notes } from "@/db/schemas/schemas";
import reviewRoute from "@/server/features/reviews/review.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "review-complete-test-user",
  email: "review-complete-test@example.com",
});

const otherUser = createTestUser({
  id: "review-complete-other-user",
  email: "review-complete-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(reviewRoute, "/reviews", { user: testUser });

const postNoteComplete = (id: string) =>
  app.request(`/reviews/notes/${id}/complete`, { method: "POST" });

const PAST = new Date("2026-01-01T00:00:00.000Z");

const insertNote = async ({
  userId = testUser.id,
  lastReviewedAt = null,
}: { userId?: string; lastReviewedAt?: Date | null } = {}) => {
  const [note] = await testDB
    .insert(notes)
    .values({
      userId,
      folderId: null,
      title: "노트",
      content: { type: "doc", content: [{ type: "paragraph" }] },
      lastReviewedAt,
      createdAt: PAST,
      updatedAt: PAST,
    })
    .returning();
  return note;
};

const selectNote = async (id: string) => {
  const [note] = await testDB.select().from(notes).where(eq(notes.id, id));
  return note;
};

describe("POST /reviews/notes/:id/complete", () => {
  beforeAll(async () => {
    await testDB.delete(user).where(inArray(user.id, userIds));
    await testDB.insert(user).values([testUser, otherUser]);
  });

  afterEach(async () => {
    await testDB.delete(notes).where(inArray(notes.userId, userIds));
  });

  afterAll(async () => {
    // notes 는 user 삭제 시 cascade 로 함께 삭제된다.
    await testDB.delete(user).where(inArray(user.id, userIds));
    await closeTestDB();
  });

  it.each([
    ["한 번도 복습하지 않은 노트를", null],
    ["이미 복습한 적 있는 노트를", PAST],
  ])(
    "%s 복습 완료하면 200과 갱신된 lastReviewedAt 을 반환하고, updatedAt 은 변경하지 않는다",
    async (_, lastReviewedAt) => {
      const note = await insertNote({ lastReviewedAt });

      const res = await postNoteComplete(note.id);

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toMatchObject({ success: true, data: { id: note.id } });

      const saved = await selectNote(note.id);
      expect(saved.lastReviewedAt).not.toBeNull();
      expect(saved.lastReviewedAt!.getTime()).toBeGreaterThan(PAST.getTime());
      expect(body.data.lastReviewedAt).toBe(saved.lastReviewedAt!.toISOString());
      expect(saved.updatedAt).toEqual(PAST);
    },
  );

  it("존재하지 않는 노트면 404를 반환한다", async () => {
    const res = await postNoteComplete(crypto.randomUUID());

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "NOTE_NOT_FOUND",
    });
  });

  it("다른 사용자의 노트면 404를 반환하고 lastReviewedAt 을 변경하지 않는다", async () => {
    const othersNote = await insertNote({ userId: otherUser.id });

    const res = await postNoteComplete(othersNote.id);

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "NOTE_NOT_FOUND",
    });
    expect((await selectNote(othersNote.id)).lastReviewedAt).toBeNull();
  });

  it("id 가 UUID 형식이 아니면 400을 반환한다", async () => {
    const res = await postNoteComplete("invalid");

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
