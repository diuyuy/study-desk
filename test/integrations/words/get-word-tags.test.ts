import { user } from "@/db/schemas/auth-schema";
import { words } from "@/db/schemas/schemas";
import wordRoute from "@/server/features/words/word.route";
import { inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "get-word-tags-test-user",
  email: "get-word-tags-test@example.com",
});
const otherUser = createTestUser({
  id: "get-word-tags-other-user",
  email: "get-word-tags-other@example.com",
});
const userIds = [testUser.id, otherUser.id];

const app = createTestApp(wordRoute, "/words", { user: testUser });

const getWordTags = () => app.request("/words/tags");

const insertWordsWithTags = (userId: string, tagsList: (string[] | null)[]) =>
  testDB.insert(words).values(
    tagsList.map((tags, i) => ({
      userId,
      term: `word-${i}`,
      meaning: "뜻",
      tags,
    })),
  );

describe("GET /words/tags", () => {
  beforeAll(async () => {
    await testDB.delete(user).where(inArray(user.id, userIds));
    await testDB.insert(user).values([testUser, otherUser]);
  });

  afterEach(async () => {
    await testDB.delete(words).where(inArray(words.userId, userIds));
  });

  afterAll(async () => {
    // words 는 user 삭제 시 cascade 로 함께 삭제된다.
    await testDB.delete(user).where(inArray(user.id, userIds));
    await closeTestDB();
  });

  it("본인 단어의 태그별 단어 수를 단어 수 내림차순, 같으면 이름순으로 반환한다", async () => {
    await insertWordsWithTags(testUser.id, [
      ["음식", "과일"],
      ["과일", "빨강"],
      ["과일", "가을"],
      ["음식"],
      [],
      null,
    ]);
    await insertWordsWithTags(otherUser.id, [["과일"], ["다른사용자"]]);

    const res = await getWordTags();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      data: {
        items: [
          { name: "과일", wordCount: 3 },
          { name: "음식", wordCount: 2 },
          { name: "가을", wordCount: 1 },
          { name: "빨강", wordCount: 1 },
        ],
      },
    });
  });

  it("태그가 있는 단어가 없으면 빈 목록을 반환한다", async () => {
    await insertWordsWithTags(testUser.id, [[], null]);
    await insertWordsWithTags(otherUser.id, [["과일"]]);

    const res = await getWordTags();

    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({ items: [] });
  });
});
