import { RESPONSE_STATUS } from "@/constants/response-status";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import { Env } from "@/types/server";
import { createMiddleware } from "hono/factory";
import { validateAccessWordPermission } from "./validate-access-word-permission";

export const noteGuard = createMiddleware<Env>(async (c, next) => {
  const db = c.get("db");
  const user = c.get("user");
  const wordId = c.req.param("wordId");

  if (!wordId) {
    throw new CommonHttpException(RESPONSE_STATUS.INVALID_REQUEST_FORMAT);
  }

  await validateAccessWordPermission(db, user.id, wordId);

  await next();
});
