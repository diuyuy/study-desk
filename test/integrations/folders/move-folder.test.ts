import { user } from "@/db/schemas/auth-schema";
import { folders } from "@/db/schemas/schemas";
import folderRoute from "@/server/features/folders/folder.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "move-folder-test-user",
  email: "move-folder-test@example.com",
});

const otherUser = createTestUser({
  id: "move-folder-other-user",
  email: "move-folder-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(folderRoute, "/folders", { user: testUser });

const moveFolder = (id: string, body: unknown) =>
  app.request(`/folders/${id}/move`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const insertFolder = async (
  values: Pick<typeof folders.$inferInsert, "userId" | "name"> &
    Partial<typeof folders.$inferInsert>,
) => {
  const [folder] = await testDB.insert(folders).values(values).returning();
  return folder;
};

const selectFolder = async (id: string) => {
  const [folder] = await testDB
    .select()
    .from(folders)
    .where(eq(folders.id, id));
  return folder;
};

describe("PATCH /folders/:id/move", () => {
  beforeAll(async () => {
    await testDB.delete(user).where(inArray(user.id, userIds));
    await testDB.insert(user).values([testUser, otherUser]);
  });

  afterEach(async () => {
    await testDB.delete(folders).where(inArray(folders.userId, userIds));
  });

  afterAll(async () => {
    // folders 는 user 삭제 시 cascade 로 함께 삭제된다.
    await testDB.delete(user).where(inArray(user.id, userIds));
    await closeTestDB();
  });

  it("다른 폴더 하위로 이동하면 200과 이동된 폴더를 반환하고 상위 폴더가 변경된다", async () => {
    const target = await insertFolder({ userId: testUser.id, name: "수학" });
    const folder = await insertFolder({ userId: testUser.id, name: "미적분" });

    const res = await moveFolder(folder.id, { parentFolderId: target.id });

    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toMatchObject({
      id: folder.id,
      parentFolderId: target.id,
      name: "미적분",
    });
    expect(await selectFolder(folder.id)).toMatchObject({
      parentFolderId: target.id,
    });
  });

  it("parentFolderId 를 null 로 지정하면 루트로 이동한다", async () => {
    const parent = await insertFolder({ userId: testUser.id, name: "수학" });
    const folder = await insertFolder({
      userId: testUser.id,
      parentFolderId: parent.id,
      name: "미적분",
    });

    const res = await moveFolder(folder.id, { parentFolderId: null });

    expect(res.status).toBe(200);
    expect((await res.json()).data).toMatchObject({ parentFolderId: null });
    expect(await selectFolder(folder.id)).toMatchObject({
      parentFolderId: null,
    });
  });

  it("현재와 같은 위치로 이동하면 변경 없이 200을 반환한다", async () => {
    const parent = await insertFolder({ userId: testUser.id, name: "수학" });
    const folder = await insertFolder({
      userId: testUser.id,
      parentFolderId: parent.id,
      name: "미적분",
    });

    const res = await moveFolder(folder.id, { parentFolderId: parent.id });

    expect(res.status).toBe(200);
    expect((await res.json()).data).toMatchObject({
      parentFolderId: parent.id,
      updatedAt: folder.updatedAt.toISOString(),
    });
  });

  it("이동할 위치에 같은 이름의 폴더가 있으면 409를 반환하고 이동하지 않는다", async () => {
    const target = await insertFolder({ userId: testUser.id, name: "수학" });
    await insertFolder({
      userId: testUser.id,
      parentFolderId: target.id,
      name: "미적분",
    });
    const folder = await insertFolder({ userId: testUser.id, name: "미적분" });

    const res = await moveFolder(folder.id, { parentFolderId: target.id });

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "FOLDER_ALREADY_EXISTS",
    });
    expect(await selectFolder(folder.id)).toMatchObject({
      parentFolderId: null,
    });
  });

  it.each([
    ["자기 자신", "self"],
    ["자신의 하위 폴더", "descendant"],
  ] as const)(
    "%s 아래로 이동하면 400을 반환하고 이동하지 않는다",
    async (_, targetType) => {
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
      const parentFolderId = targetType === "self" ? folder.id : grandChild.id;

      const res = await moveFolder(folder.id, { parentFolderId });

      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({
        success: false,
        code: "BAD_REQUEST",
      });
      expect(await selectFolder(folder.id)).toMatchObject({
        parentFolderId: null,
      });
    },
  );

  it.each([
    ["존재하지 않는 경우", async () => crypto.randomUUID()],
    [
      "다른 사용자의 폴더인 경우",
      async () =>
        (await insertFolder({ userId: otherUser.id, name: "남의 폴더" })).id,
    ],
  ])(
    "이동할 상위 폴더가 %s 404를 반환하고 이동하지 않는다",
    async (_, getParentFolderId) => {
      const folder = await insertFolder({ userId: testUser.id, name: "수학" });
      const parentFolderId = await getParentFolderId();

      const res = await moveFolder(folder.id, { parentFolderId });

      expect(res.status).toBe(404);
      expect(await res.json()).toMatchObject({
        success: false,
        code: "NOT_FOUND",
      });
      expect(await selectFolder(folder.id)).toMatchObject({
        parentFolderId: null,
      });
    },
  );

  it("이동할 폴더가 다른 사용자의 폴더라면 404를 반환하고 이동하지 않는다", async () => {
    const folder = await insertFolder({
      userId: otherUser.id,
      name: "남의 폴더",
    });
    const target = await insertFolder({ userId: testUser.id, name: "수학" });

    const res = await moveFolder(folder.id, { parentFolderId: target.id });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ code: "NOT_FOUND" });
    expect(await selectFolder(folder.id)).toMatchObject({
      parentFolderId: null,
    });
  });

  it.each([
    ["parentFolderId 가 누락된 경우", "valid", {}],
    [
      "parentFolderId 가 UUID 형식이 아닌 경우",
      "valid",
      { parentFolderId: "invalid" },
    ],
    ["id 가 UUID 형식이 아닌 경우", "invalid-id", { parentFolderId: null }],
  ])("%s 400을 반환한다", async (_, idType, body) => {
    const folder = await insertFolder({ userId: testUser.id, name: "수학" });
    const id = idType === "valid" ? folder.id : idType;

    const res = await moveFolder(id, body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
