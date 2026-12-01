import { user } from "@/db/schemas/auth-schema";
import { folders, notes } from "@/db/schemas/schemas";
import noteRoute from "@/server/features/notes/note.route";
import { inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "get-note-test-user",
  email: "get-note-test@example.com",
});

const otherUser = createTestUser({
  id: "get-note-other-user",
  email: "get-note-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(noteRoute, "/notes", { user: testUser });

const getNote = (id: string) => app.request(`/notes/${id}`);

const CONTENT = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 1 },
      content: [{ type: "text", text: "미적분" }],
    },
  ],
  meta: { version: 2 },
};

const insertNote = async (values: Partial<typeof notes.$inferInsert> = {}) => {
  const [note] = await testDB
    .insert(notes)
    .values({
      userId: testUser.id,
      folderId: null,
      title: "노트",
      content: CONTENT,
      ...values,
    })
    .returning();
  return note;
};

describe("GET /notes/:id", () => {
  beforeAll(async () => {
    await testDB.delete(user).where(inArray(user.id, userIds));
    await testDB.insert(user).values([testUser, otherUser]);
  });

  afterEach(async () => {
    await testDB.delete(notes).where(inArray(notes.userId, userIds));
    await testDB.delete(folders).where(inArray(folders.userId, userIds));
  });

  afterAll(async () => {
    // notes, folders 는 user 삭제 시 cascade 로 함께 삭제된다.
    await testDB.delete(user).where(inArray(user.id, userIds));
    await closeTestDB();
  });

  it("내 노트를 조회하면 200과 content 를 포함한 노트 상세를 반환한다", async () => {
    const [folder] = await testDB
      .insert(folders)
      .values({ userId: testUser.id, name: "수학" })
      .returning();
    const createdAt = new Date("2026-01-01T00:00:00.000Z");
    const updatedAt = new Date("2026-02-01T00:00:00.000Z");
    const lastReviewedAt = new Date("2026-03-01T00:00:00.000Z");
    const note = await insertNote({
      folderId: folder.id,
      title: "미적분 정리",
      inBasket: true,
      createdAt,
      updatedAt,
      lastReviewedAt,
    });

    const res = await getNote(note.id);

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      data: {
        id: note.id,
        folderId: folder.id,
        title: "미적분 정리",
        content: CONTENT,
        inBasket: true,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
        lastReviewedAt: lastReviewedAt.toISOString(),
      },
    });
  });

  it.each([
    ["존재하지 않는 경우", async () => crypto.randomUUID()],
    [
      "다른 사용자의 노트인 경우",
      async () => (await insertNote({ userId: otherUser.id })).id,
    ],
  ])("노트가 %s 404를 반환한다", async (_, getNoteId) => {
    const res = await getNote(await getNoteId());

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "NOTE_NOT_FOUND",
    });
  });

  it("id 가 UUID 형식이 아니면 400을 반환한다", async () => {
    const res = await getNote("invalid");

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
