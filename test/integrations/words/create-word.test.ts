import { user } from "@/db/schemas/auth-schema";
import { words } from "@/db/schemas/schemas";
import wordRoute from "@/server/features/words/word.route";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createTestApp, createTestUser } from "../../helpers/create-test-app";
import { closeTestDB, testDB } from "../../helpers/test-db";

const testUser = createTestUser({
  id: "create-word-test-user",
  email: "create-word-test@example.com",
});

const app = createTestApp(wordRoute, "/words", { user: testUser });

const postWord = (body: unknown) =>
  app.request("/words", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const selectUserWords = () =>
  testDB.select().from(words).where(eq(words.userId, testUser.id));

describe("POST /words", () => {
  beforeAll(async () => {
    await testDB.delete(user).where(eq(user.id, testUser.id));
    await testDB.insert(user).values(testUser);
  });

  afterEach(async () => {
    await testDB.delete(words).where(eq(words.userId, testUser.id));
  });

  afterAll(async () => {
    // words 는 user 삭제 시 cascade 로 함께 삭제된다.
    await testDB.delete(user).where(eq(user.id, testUser.id));
    await closeTestDB();
  });

  it("모든 필드를 입력하면 단어가 생성되고 201과 생성된 단어를 반환한다", async () => {
    const res = await postWord({
      term: "apple",
      pronunciation: "ˈæp.əl",
      meaning: "사과",
      note: "과일",
      tags: ["fruit", "food"],
    });

    expect(res.status).toBe(201);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toMatchObject({
      term: "apple",
      pronunciation: "ˈæp.əl",
      meaning: "사과",
      note: "과일",
      tags: ["fruit", "food"],
      inBasket: false,
      lastReviewedAt: null,
    });

    const saved = await selectUserWords();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      id: body.data.id,
      userId: testUser.id,
      term: "apple",
      meaning: "사과",
    });
  });

  it("선택 필드를 생략하면 pronunciation/note 는 null, tags 는 빈 배열로 생성된다", async () => {
    const res = await postWord({ term: "banana", meaning: "바나나" });

    expect(res.status).toBe(201);

    const { data } = await res.json();
    expect(data).toMatchObject({
      term: "banana",
      meaning: "바나나",
      pronunciation: null,
      note: null,
      tags: [],
    });
  });

  it("입력값의 앞뒤 공백을 제거하고, 빈 문자열인 선택 필드는 null 로, 중복 태그는 하나로 저장한다", async () => {
    const res = await postWord({
      term: "  cherry  ",
      pronunciation: "   ",
      meaning: " 체리 ",
      note: "",
      tags: [" fruit ", "fruit", "red"],
    });

    expect(res.status).toBe(201);

    const { data } = await res.json();
    expect(data).toMatchObject({
      term: "cherry",
      pronunciation: null,
      meaning: "체리",
      note: null,
      tags: ["fruit", "red"],
    });
  });

  it.each([
    ["term 이 비어 있는 경우", { term: "   ", meaning: "뜻" }],
    ["meaning 이 누락된 경우", { term: "word" }],
    ["빈 태그가 포함된 경우", { term: "word", meaning: "뜻", tags: [" "] }],
  ])("%s 400을 반환하고 단어를 저장하지 않는다", async (_, body) => {
    const res = await postWord(body);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      success: false,
      code: "REQUEST_VALIDATION_ERROR",
    });
    expect(await selectUserWords()).toHaveLength(0);
  });
});
