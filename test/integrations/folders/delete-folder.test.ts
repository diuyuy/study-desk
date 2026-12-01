import { user } from "@/db/schemas/auth-schema";
import { folders, notes } from "@/db/schemas/schemas";
import folderRoute from "@/server/features/folders/folder.route";
import { inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "delete-folder-test-user",
  email: "delete-folder-test@example.com",
});

const otherUser = createTestUser({
  id: "delete-folder-other-user",
  email: "delete-folder-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(folderRoute, "/folders", { user: testUser });

const deleteFolder = (id: string) =>
  app.request(`/folders/${id}`, { method: "DELETE" });

const insertFolder = async (
  values: Pick<typeof folders.$inferInsert, "userId" | "name"> &
    Partial<typeof folders.$inferInsert>,
) => {
  const [folder] = await testDB.insert(folders).values(values).returning();
  return folder;
};

const insertNote = async (folderId: string | null, title: string) => {
  const [note] = await testDB
    .insert(notes)
    .values({ userId: testUser.id, folderId, title, content: {} })
    .returning();
  return note;
};

const selectFolderIds = async (ids: string[]) =>
  (
    await testDB
      .select({ id: folders.id })
      .from(folders)
      .where(inArray(folders.id, ids))
  ).map(({ id }) => id);

const selectNoteIds = async (ids: string[]) =>
  (
    await testDB
      .select({ id: notes.id })
      .from(notes)
      .where(inArray(notes.id, ids))
  ).map(({ id }) => id);

describe("DELETE /folders/:id", () => {
  beforeAll(async () => {
    await testDB.delete(user).where(inArray(user.id, userIds));
    await testDB.insert(user).values([testUser, otherUser]);
  });

  afterEach(async () => {
    await testDB.delete(notes).where(inArray(notes.userId, userIds));
    await testDB.delete(folders).where(inArray(folders.userId, userIds));
  });

  afterAll(async () => {
    // folders, notes 는 user 삭제 시 cascade 로 함께 삭제된다.
    await testDB.delete(user).where(inArray(user.id, userIds));
    await closeTestDB();
  });

  it("폴더를 삭제하면 하위 폴더와 노트도 함께 삭제되고, 삭제된 ID 목록을 반환한다", async () => {
    const folder = await insertFolder({ userId: testUser.id, name: "수학" });
    const child = await insertFolder({
      userId: testUser.id,
      parentFolderId: folder.id,
      name: "미적분",
    });
    const grandChild = await insertFolder({
      userId: testUser.id,
      parentFolderId: child.id,
      name: "적분",
    });
    const sibling = await insertFolder({ userId: testUser.id, name: "영어" });

    const folderNote = await insertNote(folder.id, "수학 노트");
    const grandChildNote = await insertNote(grandChild.id, "적분 노트");
    const siblingNote = await insertNote(sibling.id, "영어 노트");
    const rootNote = await insertNote(null, "루트 노트");

    const res = await deleteFolder(folder.id);

    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.id).toBe(folder.id);
    // 삭제 대상 폴더 자신은 deletedFolderIds 에 포함되지 않는다.
    expect(body.data.deletedFolderIds).toHaveLength(2);
    expect(body.data.deletedFolderIds).toEqual(
      expect.arrayContaining([child.id, grandChild.id]),
    );
    expect(body.data.deletedNoteIds).toHaveLength(2);
    expect(body.data.deletedNoteIds).toEqual(
      expect.arrayContaining([folderNote.id, grandChildNote.id]),
    );

    expect(
      await selectFolderIds([folder.id, child.id, grandChild.id, sibling.id]),
    ).toEqual([sibling.id]);
    expect(
      (
        await selectNoteIds([
          folderNote.id,
          grandChildNote.id,
          siblingNote.id,
          rootNote.id,
        ])
      ).sort(),
    ).toEqual([siblingNote.id, rootNote.id].sort());
  });

  it("하위 항목이 없는 폴더를 삭제하면 빈 ID 목록을 반환한다", async () => {
    const folder = await insertFolder({ userId: testUser.id, name: "수학" });

    const res = await deleteFolder(folder.id);

    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({
      id: folder.id,
      deletedFolderIds: [],
      deletedNoteIds: [],
    });
    expect(await selectFolderIds([folder.id])).toHaveLength(0);
  });

  it("존재하지 않는 폴더라면 404를 반환한다", async () => {
    const res = await deleteFolder(crypto.randomUUID());

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "NOT_FOUND",
    });
  });

  it("다른 사용자의 폴더라면 404를 반환하고 삭제하지 않는다", async () => {
    const folder = await insertFolder({
      userId: otherUser.id,
      name: "남의 폴더",
    });

    const res = await deleteFolder(folder.id);

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ code: "NOT_FOUND" });
    expect(await selectFolderIds([folder.id])).toEqual([folder.id]);
  });

  it("id 가 UUID 형식이 아니라면 400을 반환한다", async () => {
    const res = await deleteFolder("invalid-id");

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
