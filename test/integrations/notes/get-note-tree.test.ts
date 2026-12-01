import { user } from "@/db/schemas/auth-schema";
import { folders, notes } from "@/db/schemas/schemas";
import noteRoute from "@/server/features/notes/note.route";
import { inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "get-note-tree-test-user",
  email: "get-note-tree-test@example.com",
});

const otherUser = createTestUser({
  id: "get-note-tree-other-user",
  email: "get-note-tree-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(noteRoute, "/notes", { user: testUser });

const getNoteTree = () => app.request("/notes/tree");

const CONTENT = { type: "doc", content: [{ type: "paragraph" }] };

const insertFolder = async (
  userId: string,
  name: string,
  parentFolderId: string | null = null,
) => {
  const [folder] = await testDB
    .insert(folders)
    .values({ userId, name, parentFolderId })
    .returning();
  return folder;
};

const insertNote = async (
  userId: string,
  title: string,
  folderId: string | null = null,
) => {
  const [note] = await testDB
    .insert(notes)
    .values({ userId, folderId, title, content: CONTENT })
    .returning();
  return note;
};

describe("GET /notes/tree", () => {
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

  it("내 폴더와 노트를 모두 반환하고, 노트는 content 없이 요약 정보만 반환한다", async () => {
    const math = await insertFolder(testUser.id, "수학");
    const calculus = await insertFolder(testUser.id, "미적분", math.id);
    const rootNote = await insertNote(testUser.id, "루트 노트");
    const nestedNote = await insertNote(testUser.id, "극한", calculus.id);

    const othersFolder = await insertFolder(otherUser.id, "남의 폴더");
    await insertNote(otherUser.id, "남의 노트", othersFolder.id);

    const res = await getNoteTree();

    expect(res.status).toBe(200);

    const { success, data } = await res.json();
    expect(success).toBe(true);

    expect(data.folders).toHaveLength(2);
    expect(data.folders).toEqual(
      expect.arrayContaining([
        {
          id: math.id,
          parentFolderId: null,
          name: "수학",
          createdAt: math.createdAt.toISOString(),
          updatedAt: math.updatedAt.toISOString(),
        },
        {
          id: calculus.id,
          parentFolderId: math.id,
          name: "미적분",
          createdAt: calculus.createdAt.toISOString(),
          updatedAt: calculus.updatedAt.toISOString(),
        },
      ]),
    );

    expect(data.notes).toHaveLength(2);
    expect(data.notes).toEqual(
      expect.arrayContaining(
        [rootNote, nestedNote].map((note) => ({
          id: note.id,
          folderId: note.folderId,
          title: note.title,
          inBasket: false,
          createdAt: note.createdAt.toISOString(),
          updatedAt: note.updatedAt.toISOString(),
          lastReviewedAt: null,
        })),
      ),
    );
  });

  it("폴더와 노트가 없으면 빈 배열을 반환한다", async () => {
    const othersFolder = await insertFolder(otherUser.id, "남의 폴더");
    await insertNote(otherUser.id, "남의 노트", othersFolder.id);

    const res = await getNoteTree();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      data: { folders: [], notes: [] },
    });
  });
});
