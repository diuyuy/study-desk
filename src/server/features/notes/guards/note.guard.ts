import { RESPONSE_STATUS } from "@/constants/response-status";
import { notes } from "@/db/schemas/schemas";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import type { Env } from "@/types/server";
import { and, eq } from "drizzle-orm";
import { createMiddleware } from "hono/factory";

export const noteGuard = createMiddleware<Env>(async (c, next) => {
  const db = c.get("db");
  const user = c.get("user");
  const noteId = c.req.param("id");

  if (!noteId) {
    throw new CommonHttpException(RESPONSE_STATUS.INVALID_REQUEST_FORMAT);
  }

  const [note] = await db
    .select({ id: notes.id })
    .from(notes)
    .where(and(eq(notes.id, noteId), eq(notes.userId, user.id)));

  if (!note) {
    throw new CommonHttpException(RESPONSE_STATUS.NOTE_NOT_FOUND);
  }

  await next();
});
