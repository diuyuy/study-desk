import { user } from "@/db/schemas/auth-schema";
import { folders, notes } from "@/db/schemas/schemas";
import noteRoute from "@/server/features/notes/note.route";
import { EMPTY_NOTE_CONTENT } from "@/shared/schemas/notes";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "create-note-test-user",
  email: "create-note-test@example.com",
});

const otherUser = createTestUser({
  id: "create-note-other-user",
  email: "create-note-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(noteRoute, "/notes", { user: testUser });

const postNote = (body: unknown) =>
  app.request("/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const insertFolder = async (userId: string, name: string) => {
  const [folder] = await testDB
    .insert(folders)
    .values({ userId, name })
    .returning();
  return folder;
};

const selectUserNotes = () =>
  testDB.select().from(notes).where(eq(notes.userId, testUser.id));

describe("POST /notes", () => {
  beforeAll(async () => {
    await testDB.delete(user).where(inArray(user.id, userIds));
    await testDB.insert(user).values([testUser, otherUser]);
  });

  afterEach(async () => {
    // notes 는 folder 삭제 시 cascade 로 함께 삭제되지만, 루트 노트가 있으므로 따로 지운다.
    await testDB.delete(notes).where(inArray(notes.userId, userIds));
    await testDB.delete(folders).where(inArray(folders.userId, userIds));
  });

  afterAll(async () => {
    // notes, folders 는 user 삭제 시 cascade 로 함께 삭제된다.
    await testDB.delete(user).where(inArray(user.id, userIds));
    await closeTestDB();
  });

  it("title, content 를 생략하면 루트에 빈 제목과 기본 내용으로 노트를 생성하고 201을 반환한다", async () => {
    const res = await postNote({ folderId: null });

    expect(res.status).toBe(201);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      id: expect.any(String),
      folderId: null,
      title: "",
      content: EMPTY_NOTE_CONTENT,
      inBasket: false,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
      lastReviewedAt: null,
    });

    const saved = await selectUserNotes();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      id: body.data.id,
      userId: testUser.id,
      folderId: null,
      title: "",
      content: EMPTY_NOTE_CONTENT,
    });
  });

  it("내 폴더를 지정하면 그 폴더에 노트를 생성하고, 제목의 앞뒤 공백을 제거하며 content 의 확장 필드를 보존한다", async () => {
    const folder = await insertFolder(testUser.id, "수학");
    const content = {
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

    const res = await postNote({
      folderId: folder.id,
      title: "  미적분 정리  ",
      content,
    });

    expect(res.status).toBe(201);

    const { data } = await res.json();
    expect(data).toMatchObject({
      folderId: folder.id,
      title: "미적분 정리",
      content,
    });

    const saved = await selectUserNotes();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      folderId: folder.id,
      title: "미적분 정리",
      content,
    });
  });

  it.each([
    ["존재하지 않는 경우", () => crypto.randomUUID()],
    [
      "다른 사용자의 폴더인 경우",
      async () => (await insertFolder(otherUser.id, "남의 폴더")).id,
    ],
  ])(
    "폴더가 %s 404를 반환하고 노트를 생성하지 않는다",
    async (_, getFolderId) => {
      const folderId = await getFolderId();

      const res = await postNote({ folderId, title: "노트" });

      expect(res.status).toBe(404);
      expect(await res.json()).toMatchObject({
        success: false,
        code: "NOT_FOUND",
      });
      expect(await selectUserNotes()).toHaveLength(0);
    },
  );

  it.each([
    ["folderId 가 누락된 경우", { title: "노트" }],
    ["folderId 가 UUID 형식이 아닌 경우", { folderId: "invalid" }],
    [
      "content 가 Tiptap 문서 형식이 아닌 경우",
      { folderId: null, content: { type: "paragraph" } },
    ],
  ])("%s 400을 반환하고 노트를 생성하지 않는다", async (_, body) => {
    const res = await postNote(body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
    expect(await selectUserNotes()).toHaveLength(0);
  });
});
