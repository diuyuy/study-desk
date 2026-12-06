import { user } from "@/db/schemas/auth-schema";
import { folders, notes } from "@/db/schemas/schemas";
import reviewRoute from "@/server/features/reviews/review.route";
import { inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "get-review-notes-test-user",
  email: "get-review-notes-test@example.com",
});

const otherUser = createTestUser({
  id: "get-review-notes-other-user",
  email: "get-review-notes-other@example.com",
});

const userIds = [testUser.id, otherUser.id];

const app = createTestApp(reviewRoute, "/reviews", { user: testUser });

const getReviewNotes = (query: Record<string, string>) =>
  app.request(`/reviews/notes?${new URLSearchParams(query)}`);

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY);

const insertNote = async ({
  userId = testUser.id,
  title = "노트",
  folderId = null,
  inBasket = false,
  createdAt = daysAgo(100),
  lastReviewedAt = null,
}: {
  userId?: string;
  title?: string;
  folderId?: string | null;
  inBasket?: boolean;
  createdAt?: Date;
  lastReviewedAt?: Date | null;
} = {}) => {
  const [note] = await testDB
    .insert(notes)
    .values({
      userId,
      folderId,
      title,
      content: { type: "doc", content: [{ type: "paragraph" }] },
      inBasket,
      createdAt,
      updatedAt: createdAt,
      lastReviewedAt,
    })
    .returning();
  return note!;
};

const insertFolder = async (name: string, parentFolderId: string | null) => {
  const [folder] = await testDB
    .insert(folders)
    .values({ userId: testUser.id, name, parentFolderId })
    .returning();
  return folder!;
};

const responseIds = async (res: Response) => {
  const body = await res.json();
  return (body.data.items as { id: string }[]).map((item) => item.id);
};

describe("GET /reviews/notes", () => {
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

  describe("source=oldest", () => {
    it("복습하지 않은 노트를 먼저, 그다음 마지막 복습일이 오래된 순으로 limit 개수만큼 반환한다", async () => {
      const reviewedOld = await insertNote({ lastReviewedAt: daysAgo(10) });
      await insertNote({ lastReviewedAt: daysAgo(1) });
      const neverNewer = await insertNote({ createdAt: daysAgo(5) });
      const neverOlder = await insertNote({ createdAt: daysAgo(50) });
      await insertNote({ userId: otherUser.id });

      const res = await getReviewNotes({ source: "oldest", limit: "3" });

      expect(res.status).toBe(200);
      expect(await responseIds(res)).toEqual([
        neverOlder.id,
        neverNewer.id,
        reviewedOld.id,
      ]);
    });

    it("노트 정보와 루트부터의 폴더 경로를 함께 반환한다", async () => {
      const root = await insertFolder("루트", null);
      const child = await insertFolder("하위", root.id);
      const lastReviewedAt = daysAgo(3);
      const createdAt = daysAgo(30);
      const note = await insertNote({
        title: "복습 노트",
        folderId: child.id,
        inBasket: true,
        createdAt,
        lastReviewedAt,
      });
      const rootNote = await insertNote({ title: "루트 노트" });

      const res = await getReviewNotes({ source: "oldest" });

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({
        success: true,
        data: {
          items: [
            {
              id: rootNote.id,
              title: "루트 노트",
              folderPath: [],
              inBasket: false,
              createdAt: rootNote.createdAt.toISOString(),
              lastReviewedAt: null,
            },
            {
              id: note.id,
              title: "복습 노트",
              folderPath: ["루트", "하위"],
              inBasket: true,
              createdAt: createdAt.toISOString(),
              lastReviewedAt: lastReviewedAt.toISOString(),
            },
          ],
        },
      });
    });
  });

  describe("source=preset", () => {
    it("preset=week 이면 이번 주에 생성된 노트만 반환한다", async () => {
      const thisWeek = await insertNote({ createdAt: new Date() });
      await insertNote({ createdAt: daysAgo(8) });

      const res = await getReviewNotes({
        source: "preset",
        preset: "week",
        timezone: "Asia/Seoul",
      });

      expect(res.status).toBe(200);
      expect(await responseIds(res)).toEqual([thisWeek.id]);
    });

    it("preset=never 이면 한 번도 복습하지 않은 노트만 반환한다", async () => {
      const never = await insertNote();
      await insertNote({ lastReviewedAt: daysAgo(1) });

      const res = await getReviewNotes({ source: "preset", preset: "never" });

      expect(res.status).toBe(200);
      expect(await responseIds(res)).toEqual([never.id]);
    });

    it("preset=month 이면 마지막 복습일이 한 달 이상 지난 노트만 반환한다", async () => {
      const old = await insertNote({ lastReviewedAt: daysAgo(40) });
      await insertNote({ lastReviewedAt: daysAgo(10) });
      await insertNote();

      const res = await getReviewNotes({ source: "preset", preset: "month" });

      expect(res.status).toBe(200);
      expect(await responseIds(res)).toEqual([old.id]);
    });
  });

  it("source=basket 이면 바구니에 담긴 본인의 노트만 반환한다", async () => {
    const inBasket = await insertNote({ inBasket: true });
    await insertNote();
    await insertNote({ userId: otherUser.id, inBasket: true });

    const res = await getReviewNotes({ source: "basket" });

    expect(res.status).toBe(200);
    expect(await responseIds(res)).toEqual([inBasket.id]);
  });

  it.each([
    ["source 가 누락된 경우", {}],
    ["source 가 허용되지 않은 값인 경우", { source: "unknown" }],
    ["limit 이 50을 초과하는 경우", { source: "oldest", limit: "51" }],
    [
      "단어 전용인 source=recommended 를 요청한 경우",
      { source: "recommended" },
    ],
    ["preset 이 누락된 경우", { source: "preset" }],
    [
      "preset=week 에서 timezone 이 유효하지 않은 경우",
      { source: "preset", preset: "week", timezone: "Invalid/Zone" },
    ],
  ])("%s 400을 반환한다", async (_, query) => {
    const res = await getReviewNotes(query);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
