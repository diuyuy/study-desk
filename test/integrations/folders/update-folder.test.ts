import { user } from "@/db/schemas/auth-schema";
import { folders } from "@/db/schemas/schemas";
import folderRoute from "@/server/features/folders/folder.route";
import { eq, inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "update-folder-test-user",
  email: "update-folder-test@example.com",
});

const otherUser = createTestUser({
  id: "update-folder-other-user",
  email: "update-folder-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(folderRoute, "/folders", { user: testUser });

const patchFolder = (id: string, body: unknown) =>
  app.request(`/folders/${id}`, {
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

describe("PATCH /folders/:id", () => {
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

  it("폴더 이름을 변경하면 200과 변경된 폴더를 반환하고, 이름의 앞뒤 공백을 제거해 저장한다", async () => {
    const parent = await insertFolder({ userId: testUser.id, name: "수학" });
    const folder = await insertFolder({
      userId: testUser.id,
      parentFolderId: parent.id,
      name: "미적분",
    });

    const res = await patchFolder(folder.id, { name: "  선형대수  " });

    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toMatchObject({
      id: folder.id,
      parentFolderId: parent.id,
      name: "선형대수",
    });

    expect(await selectFolder(folder.id)).toMatchObject({
      name: "선형대수",
      parentFolderId: parent.id,
    });
  });

  it("현재 이름과 같은 이름으로 변경하면 자기 자신과 중복으로 보지 않고 200을 반환한다", async () => {
    const folder = await insertFolder({ userId: testUser.id, name: "수학" });

    const res = await patchFolder(folder.id, { name: "수학" });

    expect(res.status).toBe(200);
  });

  it("같은 위치에 같은 이름의 폴더가 있으면 409를 반환하고 이름을 변경하지 않는다", async () => {
    await insertFolder({ userId: testUser.id, name: "영어" });
    const folder = await insertFolder({ userId: testUser.id, name: "수학" });

    const res = await patchFolder(folder.id, { name: "영어" });

    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "ALREADY_EXISTS",
    });
    expect(await selectFolder(folder.id)).toMatchObject({ name: "수학" });
  });

  it.each([
    ["존재하지 않는 경우", async () => crypto.randomUUID()],
    [
      "다른 사용자의 폴더인 경우",
      async () =>
        (await insertFolder({ userId: otherUser.id, name: "남의 폴더" })).id,
    ],
  ])("폴더가 %s 404를 반환한다", async (_, getFolderId) => {
    const folderId = await getFolderId();

    const res = await patchFolder(folderId, { name: "새 이름" });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "NOT_FOUND",
    });
  });

  it("다른 사용자의 폴더 이름은 변경되지 않는다", async () => {
    const folder = await insertFolder({
      userId: otherUser.id,
      name: "남의 폴더",
    });

    await patchFolder(folder.id, { name: "새 이름" });

    expect(await selectFolder(folder.id)).toMatchObject({ name: "남의 폴더" });
  });

  it.each([
    ["name 이 공백뿐인 경우", "valid", { name: "   " }],
    ["name 이 누락된 경우", "valid", {}],
    ["id 가 UUID 형식이 아닌 경우", "invalid-id", { name: "새 이름" }],
  ])("%s 400을 반환한다", async (_, idType, body) => {
    const folder = await insertFolder({ userId: testUser.id, name: "수학" });
    const id = idType === "valid" ? folder.id : idType;

    const res = await patchFolder(id, body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
    expect(await selectFolder(folder.id)).toMatchObject({ name: "수학" });
  });
});
