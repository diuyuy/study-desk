import { RESPONSE_STATUS } from "@/constants/response-status";
import { folders } from "@/db/schemas/schemas";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import type { Env } from "@/types/server";
import { and, eq } from "drizzle-orm";
import { createMiddleware } from "hono/factory";

export const folderGuard = createMiddleware<Env>(async (c, next) => {
  const db = c.get("db");
  const user = c.get("user");
  const folderId = c.req.param("id");

  if (!folderId) {
    throw new CommonHttpException(RESPONSE_STATUS.INVALID_REQUEST_FORMAT);
  }

  const [folder] = await db
    .select({ id: folders.id })
    .from(folders)
    .where(and(eq(folders.id, folderId), eq(folders.userId, user.id)));

  if (!folder) {
    throw new CommonHttpException(RESPONSE_STATUS.NOT_FOUND);
  }

  await next();
});
