import { user } from "@/db/schemas/auth-schema";
import { words } from "@/db/schemas/schemas";
import wordRoute from "@/server/features/words/word.route";
import { eq, inArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "delete-word-test-user",
  email: "delete-word-test@example.com",
});
const otherUser = createTestUser({
  id: "delete-word-other-user",
  email: "delete-word-other@example.com",
});
const userIds = [testUser.id, otherUser.id];

const app = createTestApp(wordRoute, "/words", { user: testUser });

const deleteWord = (id: string) =>
  app.request(`/words/${id}`, { method: "DELETE" });

const insertWord = async (userId = testUser.id, term = "apple") => {
  const [word] = await testDB
    .insert(words)
    .values({ userId, term, meaning: "뜻" })
    .returning();

  return word!;
};

const selectWord = async (id: string) => {
  const [word] = await testDB.select().from(words).where(eq(words.id, id));

  return word;
};

describe("DELETE /words/:id", () => {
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

  it("본인의 단어를 삭제하면 200과 삭제된 단어 id 를 반환하고, 다른 단어는 유지된다", async () => {
    const target = await insertWord(testUser.id, "apple");
    const remaining = await insertWord(testUser.id, "banana");

    const res = await deleteWord(target.id);

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      success: true,
      data: { id: target.id },
    });
    expect(await selectWord(target.id)).toBeUndefined();
    expect(await selectWord(remaining.id)).toBeDefined();
  });

  it("다른 사용자의 단어를 삭제하면 404를 반환하고 단어를 삭제하지 않는다", async () => {
    const word = await insertWord(otherUser.id);

    const res = await deleteWord(word.id);

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "WORD_NOT_FOUND",
    });
    expect(await selectWord(word.id)).toBeDefined();
  });

  it("존재하지 않거나 이미 삭제된 단어를 삭제하면 404를 반환한다", async () => {
    const word = await insertWord();
    await deleteWord(word.id);

    for (const id of [word.id, randomUUID()]) {
      const res = await deleteWord(id);

      expect(res.status).toBe(404);
      expect(await res.json()).toMatchObject({ code: "WORD_NOT_FOUND" });
    }
  });

  it("id 가 UUID 형식이 아니면 400을 반환한다", async () => {
    const res = await deleteWord("not-a-uuid");

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      code: "REQUEST_VALIDATION_ERROR",
    });
  });
});
