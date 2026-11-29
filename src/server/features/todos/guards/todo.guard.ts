import { RESPONSE_STATUS } from "@/constants/response-status";
import { todos } from "@/db/schemas/schemas";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import type { Env } from "@/types/server";
import { and, eq } from "drizzle-orm";
import { createMiddleware } from "hono/factory";

export const todoGuard = createMiddleware<Env>(async (c, next) => {
  const db = c.get("db");
  const user = c.get("user");
  const todoId = c.req.param("id");

  if (!todoId) {
    throw new CommonHttpException(RESPONSE_STATUS.INVALID_REQUEST_FORMAT);
  }

  const [todo] = await db
    .select({ id: todos.id })
    .from(todos)
    .where(and(eq(todos.id, todoId), eq(todos.userId, user.id)));

  if (!todo) {
    throw new CommonHttpException(RESPONSE_STATUS.TODO_ITEM_NOT_FOUND);
  }

  await next();
});
