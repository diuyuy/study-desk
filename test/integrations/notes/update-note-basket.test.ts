import { user } from "@/db/schemas/auth-schema";
import { notes } from "@/db/schemas/schemas";
import noteRoute from "@/server/features/notes/note.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "update-note-basket-test-user",
  email: "update-note-basket-test@example.com",
});

const otherUser = createTestUser({
  id: "update-note-basket-other-user",
  email: "update-note-basket-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(noteRoute, "/notes", { user: testUser });

const patchNoteBasket = (id: string, body: unknown) =>
  app.request(`/notes/${id}/basket`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const PAST = new Date("2026-01-01T00:00:00.000Z");

const insertNote = async ({
  userId = testUser.id,
  inBasket = false,
}: { userId?: string; inBasket?: boolean } = {}) => {
  const [note] = await testDB
    .insert(notes)
    .values({
      userId,
      folderId: null,
      title: "노트",
      content: { type: "doc", content: [{ type: "paragraph" }] },
      inBasket,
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

describe("PATCH /notes/:id/basket", () => {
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
    ["바구니에 담으면", false, true],
    ["바구니에서 빼면", true, false],
  ])(
    "%s 200과 변경된 상태를 반환하고, updatedAt 은 변경하지 않는다",
    async (_, before, after) => {
      const note = await insertNote({ inBasket: before });

      const res = await patchNoteBasket(note.id, { inBasket: after });

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({
        success: true,
        data: { id: note.id, inBasket: after },
      });
      expect(await selectNote(note.id)).toMatchObject({
        inBasket: after,
        updatedAt: PAST,
      });
    },
  );

  it("존재하지 않는 노트면 404를 반환한다", async () => {
    const res = await patchNoteBasket(crypto.randomUUID(), { inBasket: true });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "NOTE_NOT_FOUND",
    });
  });

  it("다른 사용자의 노트면 404를 반환하고 상태를 변경하지 않는다", async () => {
    const othersNote = await insertNote({ userId: otherUser.id });

    const res = await patchNoteBasket(othersNote.id, { inBasket: true });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "NOTE_NOT_FOUND",
    });
    expect((await selectNote(othersNote.id)).inBasket).toBe(false);
  });

  it.each([
    ["inBasket 이 누락된 경우", undefined, {}],
    ["inBasket 이 boolean 이 아닌 경우", undefined, { inBasket: "true" }],
    ["id 가 UUID 형식이 아닌 경우", "invalid", { inBasket: true }],
  ])("%s 400을 반환하고 상태를 변경하지 않는다", async (_, id, body) => {
    const note = await insertNote();

    const res = await patchNoteBasket(id ?? note.id, body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
    expect((await selectNote(note.id)).inBasket).toBe(false);
  });
});
