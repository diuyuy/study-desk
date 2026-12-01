import { globalExceptionHandler } from "@/server/common/errors/global-exception-handler";
import type { Env } from "@/types/server";
import { Hono } from "hono";
import pino from "pino";
import { testDB } from "./test-db";

type Variables = Env["Variables"];
type TestUser = Variables["user"];

export interface CreateTestAppOptions {
  /** 라우트 핸들러에서 `c.var.user`로 사용할 사용자. 생략 시 `createTestUser()` 기본값 */
  user?: TestUser;
  /** 생략 시 테스트 전용 DB(`testDB`) */
  db?: Variables["db"];
  /** 생략 시 출력하지 않는 silent 로거 */
  logger?: Variables["logger"];
  /** 라우트에서 `c.var.auth`를 사용하는 경우에만 주입 */
  auth?: Variables["auth"];
}

const silentLogger: Variables["logger"] = pino<string>({ level: "silent" });

export const createTestUser = (overrides: Partial<TestUser> = {}): TestUser => {
  const now = new Date();

  return {
    id: "test-user-id",
    name: "Test User",
    email: "test@example.com",
    emailVerified: true,
    image: null,
    createdAt: now,
    updatedAt: now,
    role: "user",
    ...overrides,
  };
};

/**
 * `{feature}.route.ts`의 Hono 라우트를 인증/로깅 미들웨어 없이 테스트할 수 있는 앱을 생성합니다.
 * 라우트는 `routePath`에 마운트되므로 실제 API와 같이 `/api`를 뺀 경로로 요청하면 됩니다.
 *
 * @example
 * const app = createTestApp(wordRoute, "/words", { user: createTestUser({ id: "u1" }) });
 * const res = await app.request("/words/tags");
 */
export const createTestApp = (
  route: Hono<Env>,
  routePath: string,
  options: CreateTestAppOptions = {},
) => {
  const {
    user = createTestUser(),
    db = testDB,
    logger = silentLogger,
    auth,
  } = options;

  const app = new Hono<Env>();
  app.onError(globalExceptionHandler);

  app.use(async (c, next) => {
    c.set("db", db);
    c.set("user", user);
    c.set("logger", logger);
    if (auth) {
      c.set("auth", auth);
    }

    await next();
  });

  app.route(routePath, route);

  return app;
};
