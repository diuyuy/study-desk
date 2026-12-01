import { user } from "@/db/schemas/auth-schema";
import { folders } from "@/db/schemas/schemas";
import folderRoute from "@/server/features/folders/folder.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "create-folder-test-user",
  email: "create-folder-test@example.com",
});

const otherUser = createTestUser({
  id: "create-folder-other-user",
  email: "create-folder-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(folderRoute, "/folders", { user: testUser });

const postFolder = (body: unknown) =>
  app.request("/folders", {
    method: "POST",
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

const selectUserFolders = () =>
  testDB.select().from(folders).where(eq(folders.userId, testUser.id));

describe("POST /folders", () => {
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

  it("루트에 폴더를 생성하면 201과 생성된 폴더를 반환하고, 이름의 앞뒤 공백을 제거해 저장한다", async () => {
    const res = await postFolder({ parentFolderId: null, name: "  수학  " });

    expect(res.status).toBe(201);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toMatchObject({
      id: expect.any(String),
      parentFolderId: null,
      name: "수학",
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });

    const saved = await selectUserFolders();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      id: body.data.id,
      userId: testUser.id,
      parentFolderId: null,
      name: "수학",
    });
  });

  it("존재하는 상위 폴더를 지정하면 그 하위에 폴더가 생성된다", async () => {
    const parent = await insertFolder({ userId: testUser.id, name: "수학" });

    const res = await postFolder({ parentFolderId: parent.id, name: "미적분" });

    expect(res.status).toBe(201);

    const { data } = await res.json();
    expect(data).toMatchObject({ parentFolderId: parent.id, name: "미적분" });
  });

  it("같은 위치에 같은 이름의 폴더가 있으면 409를 반환하고 폴더를 생성하지 않는다", async () => {
    await insertFolder({ userId: testUser.id, name: "수학" });

    const res = await postFolder({ parentFolderId: null, name: "수학" });

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "ALREADY_EXISTS",
    });
    expect(await selectUserFolders()).toHaveLength(1);
  });

  it("같은 이름이라도 상위 폴더가 다르거나 다른 사용자의 폴더라면 생성할 수 있다", async () => {
    const parent = await insertFolder({ userId: testUser.id, name: "수학" });
    await insertFolder({ userId: otherUser.id, name: "미적분" });
    await insertFolder({ userId: testUser.id, name: "미적분" });

    const res = await postFolder({ parentFolderId: parent.id, name: "미적분" });

    expect(res.status).toBe(201);
  });

  it.each([
    ["존재하지 않는 경우", () => crypto.randomUUID()],
    [
      "다른 사용자의 폴더인 경우",
      async () =>
        (await insertFolder({ userId: otherUser.id, name: "남의 폴더" })).id,
    ],
  ])(
    "상위 폴더가 %s 404를 반환하고 폴더를 생성하지 않는다",
    async (_, getParentFolderId) => {
      const parentFolderId = await getParentFolderId();

      const res = await postFolder({ parentFolderId, name: "새 폴더" });

      expect(res.status).toBe(404);
      expect(await res.json()).toMatchObject({
        success: false,
        code: "NOT_FOUND",
      });
      expect(await selectUserFolders()).toHaveLength(0);
    },
  );

  it.each([
    ["name 이 공백뿐인 경우", { parentFolderId: null, name: "   " }],
    ["parentFolderId 가 누락된 경우", { name: "폴더" }],
    [
      "parentFolderId 가 UUID 형식이 아닌 경우",
      { parentFolderId: "invalid", name: "폴더" },
    ],
  ])("%s 400을 반환하고 폴더를 생성하지 않는다", async (_, body) => {
    const res = await postFolder(body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
    expect(await selectUserFolders()).toHaveLength(0);
  });
});
