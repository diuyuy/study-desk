import { user } from "@/db/schemas/auth-schema";
import { folders, notes } from "@/db/schemas/schemas";
import noteRoute from "@/server/features/notes/note.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "batch-delete-entries-test-user",
  email: "batch-delete-entries-test@example.com",
});

const otherUser = createTestUser({
  id: "batch-delete-entries-other-user",
  email: "batch-delete-entries-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(noteRoute, "/notes", { user: testUser });

const batchDelete = (body: unknown) =>
  app.request("/notes/batch/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const insertFolder = async (
  name: string,
  parentFolderId: string | null = null,
  userId: string = testUser.id,
) => {
  const [folder] = await testDB
    .insert(folders)
    .values({ userId, name, parentFolderId })
    .returning();
  return folder;
};

const insertNote = async (
  folderId: string | null = null,
  userId: string = testUser.id,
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

/** 테스트 사용자에게 남아 있는 노트·폴더 id 를 정렬해 돌려준다. */
const selectRemainingIds = async () => {
  const folderRows = await testDB
    .select({ id: folders.id })
    .from(folders)
    .where(eq(folders.userId, testUser.id));
  const noteRows = await testDB
    .select({ id: notes.id })
    .from(notes)
    .where(eq(notes.userId, testUser.id));

  return {
    folderIds: folderRows.map(({ id }) => id).sort(),
    noteIds: noteRows.map(({ id }) => id).sort(),
  };
};

const sortedIds = (...items: { id: string }[]) =>
  items.map(({ id }) => id).sort();

describe("POST /notes/batch/delete", () => {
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

  it("노트와 폴더를 삭제하면 200과 함께 삭제된 하위 폴더·노트까지 모두 반환하고, 선택하지 않은 항목은 남긴다", async () => {
    // 수학(선택) > 미적분 > noteInCalculus, 수학 > noteInMath
    // 물리 > noteInPhysics, rootNote(선택), keptNote
    const math = await insertFolder("수학");
    const calculus = await insertFolder("미적분", math.id);
    const physics = await insertFolder("물리");
    const noteInMath = await insertNote(math.id);
    const noteInCalculus = await insertNote(calculus.id);
    const noteInPhysics = await insertNote(physics.id);
    const rootNote = await insertNote();
    const keptNote = await insertNote();

    const res = await batchDelete({
      noteIds: [rootNote.id],
      folderIds: [math.id],
    });

    expect(res.status).toBe(200);

    const { success, data } = await res.json();
    expect(success).toBe(true);
    expect(data.deletedFolderIds.sort()).toEqual(sortedIds(math, calculus));
    expect(data.deletedNoteIds.sort()).toEqual(
      sortedIds(rootNote, noteInMath, noteInCalculus),
    );

    expect(await selectRemainingIds()).toEqual({
      folderIds: sortedIds(physics),
      noteIds: sortedIds(noteInPhysics, keptNote),
    });
  });

  it("선택한 폴더 안의 항목을 함께 선택하거나 같은 id 를 중복으로 보내도, 응답에 id 가 한 번씩만 담긴다", async () => {
    const math = await insertFolder("수학");
    const calculus = await insertFolder("미적분", math.id);
    const noteInCalculus = await insertNote(calculus.id);

    const res = await batchDelete({
      noteIds: [noteInCalculus.id, noteInCalculus.id.toUpperCase()],
      folderIds: [math.id, calculus.id, math.id],
    });

    expect(res.status).toBe(200);

    const { data } = await res.json();
    expect(data.deletedFolderIds.sort()).toEqual(sortedIds(math, calculus));
    expect(data.deletedNoteIds).toEqual([noteInCalculus.id]);

    expect(await selectRemainingIds()).toEqual({ folderIds: [], noteIds: [] });
  });

  it.each<
    [string, () => Promise<{ noteIds?: string[]; folderIds?: string[] }>]
  >([
    [
      "존재하지 않는 노트가 포함된 경우",
      async () => ({ noteIds: [crypto.randomUUID()] }),
    ],
    [
      "다른 사용자의 노트가 포함된 경우",
      async () => ({ noteIds: [(await insertNote(null, otherUser.id)).id] }),
    ],
    [
      "다른 사용자의 폴더가 포함된 경우",
      async () => ({
        folderIds: [(await insertFolder("남의 폴더", null, otherUser.id)).id],
      }),
    ],
  ])("%s 404를 반환하고 아무것도 삭제하지 않는다", async (_, getIds) => {
    const folder = await insertFolder("수학");
    const note = await insertNote();
    await insertNote(folder.id);
    const before = await selectRemainingIds();
    const ids = await getIds();

    const res = await batchDelete({
      noteIds: [note.id, ...(ids.noteIds ?? [])],
      folderIds: [folder.id, ...(ids.folderIds ?? [])],
    });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "NOT_FOUND",
    });
    expect(await selectRemainingIds()).toEqual(before);
  });

  it.each([
    ["선택한 노트와 폴더가 하나도 없는 경우", { noteIds: [], folderIds: [] }],
    ["folderIds 가 누락된 경우", { noteIds: [crypto.randomUUID()] }],
    [
      "id 목록에 UUID 형식이 아닌 값이 있는 경우",
      { noteIds: ["invalid"], folderIds: [] },
    ],
  ])("%s 400을 반환한다", async (_, body) => {
    const res = await batchDelete(body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
