import { user } from "@/db/schemas/auth-schema";
import { words } from "@/db/schemas/schemas";
import wordRoute from "@/server/features/words/word.route";
import { eq, inArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "update-word-test-user",
  email: "update-word-test@example.com",
});
const otherUser = createTestUser({
  id: "update-word-other-user",
  email: "update-word-other@example.com",
});
const userIds = [testUser.id, otherUser.id];

const app = createTestApp(wordRoute, "/words", { user: testUser });

const patchWord = (id: string, body: unknown) =>
  app.request(`/words/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const insertWord = async (userId = testUser.id) => {
  const [word] = await testDB
    .insert(words)
    .values({
      userId,
      term: "apple",
      pronunciation: "ˈæp.əl",
      meaning: "사과",
      note: "과일",
      tags: ["fruit"],
      updatedAt: new Date("2024-01-01T00:00:00.000Z"),
    })
    .returning();

  return word!;
};

const selectWord = async (id: string) => {
  const [word] = await testDB.select().from(words).where(eq(words.id, id));

  return word;
};

describe("PATCH /words/:id", () => {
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

  it("요청에 포함된 필드만 수정하고 나머지 필드는 유지하며 updatedAt 을 갱신한다", async () => {
    const word = await insertWord();

    const res = await patchWord(word.id, { meaning: "  사과(열매)  " });

    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toMatchObject({
      id: word.id,
      term: "apple",
      pronunciation: "ˈæp.əl",
      meaning: "사과(열매)",
      note: "과일",
      tags: ["fruit"],
    });

    const saved = await selectWord(word.id);
    expect(saved).toMatchObject({ term: "apple", meaning: "사과(열매)" });
    expect(saved!.updatedAt.getTime()).toBeGreaterThan(
      word.updatedAt.getTime(),
    );
  });

  it("선택 필드에 null 이나 빈 문자열을 보내면 null 로 비우고, 태그는 중복을 제거해 교체한다", async () => {
    const word = await insertWord();

    const res = await patchWord(word.id, {
      pronunciation: null,
      note: "   ",
      tags: ["food", "food", "red"],
    });

    expect(res.status).toBe(200);

    const saved = await selectWord(word.id);
    expect(saved).toMatchObject({
      pronunciation: null,
      note: null,
      tags: ["food", "red"],
    });
  });

  it("다른 사용자의 단어를 수정하면 404를 반환하고 단어를 변경하지 않는다", async () => {
    const word = await insertWord(otherUser.id);

    const res = await patchWord(word.id, { meaning: "변경" });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "WORD_NOT_FOUND",
    });
    expect((await selectWord(word.id))!.meaning).toBe("사과");
  });

  it("존재하지 않는 단어를 수정하면 404를 반환한다", async () => {
    const res = await patchWord(randomUUID(), { meaning: "변경" });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ code: "WORD_NOT_FOUND" });
  });

  it.each([
    ["수정할 값이 없는 경우", {}],
    ["term 을 빈 문자열로 수정하는 경우", { term: "   " }],
  ])("%s 400을 반환하고 단어를 변경하지 않는다", async (_, body) => {
    const word = await insertWord();

    const res = await patchWord(word.id, body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
    expect((await selectWord(word.id))!.term).toBe("apple");
  });

  it("id 가 UUID 형식이 아니면 400을 반환한다", async () => {
    const res = await patchWord("not-a-uuid", { meaning: "변경" });

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
