import { RESPONSE_STATUS } from "@/constants/response-status";
import { Env } from "@/types/server.js";
import { createMiddleware } from "hono/factory";
import { CommonHttpException } from "../errors/common-http-exception";

export const sessionMiddleware = createMiddleware<Env>(async (c, next) => {
  const auth = c.get("auth");

  const session = await auth.api.getSession({ headers: c.req.raw.headers });

  if (!session) {
    throw new CommonHttpException(RESPONSE_STATUS.INVALID_SESSION);
  }

  c.set("user", session.user);

  await next();
});
