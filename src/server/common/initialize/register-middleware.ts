import { Env } from "@/types/server";
import { structuredLogger } from "@hono/structured-logger";
import { Hono } from "hono";
import { logger } from "hono/logger";
import { requestId } from "hono/request-id";
import pino from "pino";
import { setupAuthMiddleware } from "../middleware/setup-auth.middleware";
import { setupDBMiddleware } from "../middleware/setup-db.middleware";

const rootLogger = pino();

export const registerMiddlewares = (app: Hono<Env>) => {
  app.use(logger());
  app.use(requestId());
  app.use(
    structuredLogger({
      createLogger: (c) => rootLogger.child({ requestId: c.var.requestId }),
      onResponse: () => {},
    }),
  );
  // app.use("*", (c, next) => {
  //   const middleware = cors({
  //     origin: process.env.CORS_ORIGIN?.split(",") ?? [],
  //     maxAge: 86400, // 24 * 3600
  //     credentials: true,
  //   });

  //   return middleware(c, next);
  // });

  app.use(setupDBMiddleware);
  app.use(setupAuthMiddleware);

  app.on(["POST", "GET"], "/auth/*", (c) => {
    const auth = c.get("auth");

    return auth.handler(c.req.raw);
  });
};
