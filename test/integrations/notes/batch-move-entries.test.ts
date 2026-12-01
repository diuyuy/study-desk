import { user } from "@/db/schemas/auth-schema";
import { folders, notes } from "@/db/schemas/schemas";
import noteRoute from "@/server/features/notes/note.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "batch-move-entries-test-user",
  email: "batch-move-entries-test@example.com",
});

const otherUser = createTestUser({
  id: "batch-move-entries-other-user",
  email: "batch-move-entries-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(noteRoute, "/notes", { user: testUser });

const batchMove = (body: unknown) =>
  app.request("/notes/batch/move", {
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

/** 테스트 사용자의 노트·폴더 위치를 id 기준으로 모아 비교하기 쉽게 만든다. */
const selectLocations = async () => {
  const folderRows = await testDB
    .select({ id: folders.id, parentFolderId: folders.parentFolderId })
    .from(folders)
    .where(eq(folders.userId, testUser.id));
  const noteRows = await testDB
    .select({ id: notes.id, folderId: notes.folderId })
    .from(notes)
    .where(eq(notes.userId, testUser.id));

  return {
    folders: Object.fromEntries(
      folderRows.map(({ id, parentFolderId }) => [id, parentFolderId]),
    ),
    notes: Object.fromEntries(
      noteRows.map(({ id, folderId }) => [id, folderId]),
    ),
  };
};

describe("POST /notes/batch/move", () => {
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

  it("여러 노트와 폴더를 대상 폴더로 옮기면 200과 옮겨진 항목을 반환하고, 폴더의 하위 항목은 폴더를 따라간다", async () => {
    const target = await insertFolder("대상");
    const math = await insertFolder("수학");
    const calculus = await insertFolder("미적분", math.id);
    const noteInMath = await insertNote(math.id);
    const rootNote = await insertNote();

    const res = await batchMove({
      noteIds: [rootNote.id],
      folderIds: [math.id],
      targetFolderId: target.id,
    });

    expect(res.status).toBe(200);

    const { success, data } = await res.json();
    expect(success).toBe(true);
    expect(data.notes).toEqual([{ id: rootNote.id, folderId: target.id }]);
    expect(data.folders).toEqual([
      expect.objectContaining({
        id: math.id,
        parentFolderId: target.id,
        name: "수학",
      }),
    ]);

    const locations = await selectLocations();
    expect(locations.notes).toEqual({
      [rootNote.id]: target.id,
      [noteInMath.id]: math.id,
    });
    expect(locations.folders).toMatchObject({
      [math.id]: target.id,
      [calculus.id]: math.id,
    });
  });

  it("이미 대상 위치에 있거나 함께 선택된 폴더 안에 있는 항목은 옮기지 않고 응답에서도 제외한다", async () => {
    // 수학(루트, 선택) > 미적분(선택) > noteInCalculus(선택)
    // 물리(루트) > noteInPhysics(선택), rootNote(루트, 선택)
    const math = await insertFolder("수학");
    const calculus = await insertFolder("미적분", math.id);
    const physics = await insertFolder("물리");
    const noteInCalculus = await insertNote(calculus.id);
    const noteInPhysics = await insertNote(physics.id);
    const rootNote = await insertNote();

    const res = await batchMove({
      noteIds: [rootNote.id, noteInCalculus.id, noteInPhysics.id],
      folderIds: [math.id, calculus.id],
      targetFolderId: null,
    });

    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({
      notes: [{ id: noteInPhysics.id, folderId: null }],
      folders: [],
    });

    const locations = await selectLocations();
    expect(locations.notes).toEqual({
      [noteInCalculus.id]: calculus.id,
      [noteInPhysics.id]: null,
      [rootNote.id]: null,
    });
    expect(locations.folders).toEqual({
      [math.id]: null,
      [calculus.id]: math.id,
      [physics.id]: null,
    });
  });

  it.each([
    [
      "존재하지 않는 노트가 포함된 경우",
      async () => ({
        noteIds: [crypto.randomUUID()],
        folderIds: [],
      }),
    ],
    [
      "다른 사용자의 폴더가 포함된 경우",
      async () => ({
        noteIds: [],
        folderIds: [(await insertFolder("남의 폴더", null, otherUser.id)).id],
      }),
    ],
    [
      "대상 폴더가 존재하지 않는 경우",
      async () => ({
        targetFolderId: crypto.randomUUID(),
      }),
    ],
    [
      "대상 폴더가 다른 사용자의 폴더인 경우",
      async () => ({
        targetFolderId: (await insertFolder("남의 폴더", null, otherUser.id))
          .id,
      }),
    ],
  ])("%s 404를 반환하고 아무것도 옮기지 않는다", async (_, getOverrides) => {
    const target = await insertFolder("대상");
    const note = await insertNote();
    const folder = await insertFolder("수학");
    const before = await selectLocations();

    const res = await batchMove({
      noteIds: [note.id],
      folderIds: [folder.id],
      targetFolderId: target.id,
      ...(await getOverrides()),
    });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "NOT_FOUND",
    });
    expect(await selectLocations()).toEqual(before);
  });

  it.each([
    ["자기 자신", (math: { id: string }) => math.id],
    ["하위 폴더", (_: unknown, calculus: { id: string }) => calculus.id],
  ])(
    "선택한 폴더를 %s 안으로 옮기면 400을 반환하고 아무것도 옮기지 않는다",
    async (_, getTargetId) => {
      const math = await insertFolder("수학");
      const calculus = await insertFolder("미적분", math.id);
      const note = await insertNote();
      const before = await selectLocations();

      const res = await batchMove({
        noteIds: [note.id],
        folderIds: [math.id],
        targetFolderId: getTargetId(math, calculus),
      });

      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({
        success: false,
        code: "BAD_REQUEST",
      });
      expect(await selectLocations()).toEqual(before);
    },
  );

  it.each([
    ["대상 폴더에 같은 이름의 폴더가 이미 있는 경우", true],
    ["함께 옮기는 폴더끼리 이름이 같은 경우", false],
  ])("%s 409를 반환하고 아무것도 옮기지 않는다", async (_, existsInTarget) => {
    const target = await insertFolder("대상");
    const a = await insertFolder("A");
    const b = await insertFolder("B");
    const movingFolder = await insertFolder("수학", a.id);
    const folderIds = [movingFolder.id];
    if (existsInTarget) {
      await insertFolder("수학", target.id);
    } else {
      folderIds.push((await insertFolder("수학", b.id)).id);
    }
    const before = await selectLocations();

    const res = await batchMove({
      noteIds: [],
      folderIds,
      targetFolderId: target.id,
    });

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "FOLDER_ALREADY_EXISTS",
    });
    expect(await selectLocations()).toEqual(before);
  });

  it.each([
    [
      "선택한 노트와 폴더가 하나도 없는 경우",
      { noteIds: [], folderIds: [], targetFolderId: null },
    ],
    [
      "targetFolderId 가 누락된 경우",
      { noteIds: [crypto.randomUUID()], folderIds: [] },
    ],
    [
      "id 목록에 UUID 형식이 아닌 값이 있는 경우",
      { noteIds: ["invalid"], folderIds: [], targetFolderId: null },
    ],
  ])("%s 400을 반환한다", async (_, body) => {
    const res = await batchMove(body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
