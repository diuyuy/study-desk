import { user } from "@/db/schemas/auth-schema";
import { folders, notes } from "@/db/schemas/schemas";
import noteRoute from "@/server/features/notes/note.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "delete-note-test-user",
  email: "delete-note-test@example.com",
});

const otherUser = createTestUser({
  id: "delete-note-other-user",
  email: "delete-note-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(noteRoute, "/notes", { user: testUser });

const deleteNote = (id: string) =>
  app.request(`/notes/${id}`, { method: "DELETE" });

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
    })
    .returning();
  return note;
};

const selectNote = async (id: string) => {
  const [note] = await testDB.select().from(notes).where(eq(notes.id, id));
  return note;
};

describe("DELETE /notes/:id", () => {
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

  it("노트를 삭제하면 200과 삭제된 노트 id 를 반환하고, 다른 노트와 폴더에는 영향을 주지 않는다", async () => {
    const [folder] = await testDB
      .insert(folders)
      .values({ userId: testUser.id, name: "수학" })
      .returning();
    const target = await insertNote(testUser.id, folder.id);
    const sibling = await insertNote(testUser.id, folder.id);

    const res = await deleteNote(target.id);

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      data: { id: target.id },
    });

    expect(await selectNote(target.id)).toBeUndefined();
    expect(await selectNote(sibling.id)).toBeDefined();

    const [savedFolder] = await testDB
      .select()
      .from(folders)
      .where(eq(folders.id, folder.id));
    expect(savedFolder).toBeDefined();
  });

  it("존재하지 않는 노트를 삭제하면 404를 반환한다", async () => {
    const res = await deleteNote(crypto.randomUUID());

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "NOTE_NOT_FOUND",
    });
  });

  it("다른 사용자의 노트를 삭제하면 404를 반환하고 노트를 삭제하지 않는다", async () => {
    const othersNote = await insertNote(otherUser.id);

    const res = await deleteNote(othersNote.id);

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "NOTE_NOT_FOUND",
    });
    expect(await selectNote(othersNote.id)).toBeDefined();
  });

  it("id 가 UUID 형식이 아니면 400을 반환한다", async () => {
    const res = await deleteNote("invalid");

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
