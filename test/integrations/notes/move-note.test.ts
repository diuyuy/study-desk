import { user } from "@/db/schemas/auth-schema";
import { folders, notes } from "@/db/schemas/schemas";
import noteRoute from "@/server/features/notes/note.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "move-note-test-user",
  email: "move-note-test@example.com",
});

const otherUser = createTestUser({
  id: "move-note-other-user",
  email: "move-note-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(noteRoute, "/notes", { user: testUser });

const moveNote = (id: string, body: unknown) =>
  app.request(`/notes/${id}/move`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const PAST = new Date("2026-01-01T00:00:00.000Z");

const insertFolder = async (userId: string, name: string) => {
  const [folder] = await testDB
    .insert(folders)
    .values({ userId, name })
    .returning();
  return folder;
};

const insertNote = async (
  userId: string = testUser.id,
  folderId: string | null = null,
) => {
  const [note] = await testDB
    .insert(notes)
    .values({
      userId,
      folderId,
      title: "노트",
      content: { type: "doc", content: [{ type: "paragraph" }] },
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

describe("PATCH /notes/:id/move", () => {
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

  it("루트의 노트를 내 폴더로 옮기면 200과 이동된 위치를 반환하고, updatedAt 은 변경하지 않는다", async () => {
    const folder = await insertFolder(testUser.id, "수학");
    const note = await insertNote();

    const res = await moveNote(note.id, { folderId: folder.id });

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      data: { id: note.id, folderId: folder.id },
    });
    expect(await selectNote(note.id)).toMatchObject({
      folderId: folder.id,
      updatedAt: PAST,
    });
  });

  it("folderId 를 null 로 보내면 노트를 루트로 옮긴다", async () => {
    const folder = await insertFolder(testUser.id, "수학");
    const note = await insertNote(testUser.id, folder.id);

    const res = await moveNote(note.id, { folderId: null });

    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({ id: note.id, folderId: null });
    expect((await selectNote(note.id)).folderId).toBeNull();
  });

  it("folderId 를 대문자 UUID 로 보내도 같은 폴더로 인식해 옮긴다", async () => {
    const folder = await insertFolder(testUser.id, "수학");
    const note = await insertNote();

    const res = await moveNote(note.id, { folderId: folder.id.toUpperCase() });

    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({
      id: note.id,
      folderId: folder.id,
    });
    expect((await selectNote(note.id)).folderId).toBe(folder.id);
  });

  it.each([
    ["존재하지 않는 경우", async () => crypto.randomUUID()],
    [
      "다른 사용자의 노트인 경우",
      async () => (await insertNote(otherUser.id)).id,
    ],
  ])("노트가 %s 404를 반환한다", async (_, getNoteId) => {
    const folder = await insertFolder(testUser.id, "수학");
    const noteId = await getNoteId();

    const res = await moveNote(noteId, { folderId: folder.id });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "NOTE_NOT_FOUND",
    });

    const saved = await selectNote(noteId);
    if (saved) {
      expect(saved.folderId).toBeNull();
    }
  });

  it.each([
    ["존재하지 않는 경우", async () => crypto.randomUUID()],
    [
      "다른 사용자의 폴더인 경우",
      async () => (await insertFolder(otherUser.id, "남의 폴더")).id,
    ],
  ])(
    "옮길 폴더가 %s 404를 반환하고 노트를 옮기지 않는다",
    async (_, getFolderId) => {
      const note = await insertNote();
      const folderId = await getFolderId();

      const res = await moveNote(note.id, { folderId });

      expect(res.status).toBe(404);
      expect(await res.json()).toMatchObject({
        success: false,
        code: "NOT_FOUND",
      });
      expect((await selectNote(note.id)).folderId).toBeNull();
    },
  );

  it.each([
    ["folderId 가 누락된 경우", undefined, {}],
    ["folderId 가 UUID 형식이 아닌 경우", undefined, { folderId: "invalid" }],
    ["id 가 UUID 형식이 아닌 경우", "invalid", { folderId: null }],
  ])("%s 400을 반환한다", async (_, id, body) => {
    const note = await insertNote();

    const res = await moveNote(id ?? note.id, body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
