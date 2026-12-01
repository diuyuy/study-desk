import { user } from "@/db/schemas/auth-schema";
import { notes } from "@/db/schemas/schemas";
import noteRoute from "@/server/features/notes/note.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "update-note-test-user",
  email: "update-note-test@example.com",
});

const otherUser = createTestUser({
  id: "update-note-other-user",
  email: "update-note-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(noteRoute, "/notes", { user: testUser });

const patchNote = (id: string, body: unknown) =>
  app.request(`/notes/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const ORIGINAL_CONTENT = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "원본" }] }],
};

const PAST = new Date("2026-01-01T00:00:00.000Z");

const insertNote = async (userId: string = testUser.id) => {
  const [note] = await testDB
    .insert(notes)
    .values({
      userId,
      folderId: null,
      title: "원본 제목",
      content: ORIGINAL_CONTENT,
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

describe("PATCH /notes/:id", () => {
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

  it("title 과 content 를 수정하면 200과 content 를 제외한 노트 요약을 반환하고, 제목의 앞뒤 공백을 제거하며 updatedAt 을 갱신한다", async () => {
    const note = await insertNote();
    const content = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "수정" }] },
      ],
    };

    const res = await patchNote(note.id, { title: "  수정된 제목  ", content });

    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      id: note.id,
      folderId: null,
      title: "수정된 제목",
      inBasket: false,
      createdAt: PAST.toISOString(),
      updatedAt: expect.any(String),
      lastReviewedAt: null,
    });
    expect(new Date(body.data.updatedAt).getTime()).toBeGreaterThan(
      PAST.getTime(),
    );

    const saved = await selectNote(note.id);
    expect(saved).toMatchObject({ title: "수정된 제목", content });
    expect(saved.updatedAt.getTime()).toBeGreaterThan(PAST.getTime());
  });

  it.each([
    [
      "title 만 보내면 content 는 유지된다",
      { title: "새 제목" },
      { title: "새 제목", content: ORIGINAL_CONTENT },
    ],
    [
      "content 만 보내면 title 은 유지된다",
      { content: { type: "doc", content: [] } },
      { title: "원본 제목", content: { type: "doc", content: [] } },
    ],
  ])("%s", async (_, body, expected) => {
    const note = await insertNote();

    const res = await patchNote(note.id, body);

    expect(res.status).toBe(200);
    expect(await selectNote(note.id)).toMatchObject(expected);
  });

  it.each([
    ["존재하지 않는 경우", async () => crypto.randomUUID()],
    [
      "다른 사용자의 노트인 경우",
      async () => (await insertNote(otherUser.id)).id,
    ],
  ])(
    "노트가 %s 404를 반환하고 노트를 수정하지 않는다",
    async (_, getNoteId) => {
      const noteId = await getNoteId();

      const res = await patchNote(noteId, { title: "수정된 제목" });

      expect(res.status).toBe(404);
      expect(await res.json()).toMatchObject({
        success: false,
        code: "NOTE_NOT_FOUND",
      });

      const saved = await selectNote(noteId);
      if (saved) {
        expect(saved).toMatchObject({ title: "원본 제목", updatedAt: PAST });
      }
    },
  );

  it.each([
    ["수정할 값이 없는 경우", undefined, {}],
    ["id 가 UUID 형식이 아닌 경우", "invalid", { title: "수정된 제목" }],
    [
      "content 가 Tiptap 문서 형식이 아닌 경우",
      undefined,
      { content: { type: "paragraph" } },
    ],
  ])("%s 400을 반환하고 노트를 수정하지 않는다", async (_, id, body) => {
    const note = await insertNote();

    const res = await patchNote(id ?? note.id, body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
    expect(await selectNote(note.id)).toMatchObject({
      title: "원본 제목",
      content: ORIGINAL_CONTENT,
      updatedAt: PAST,
    });
  });
});
