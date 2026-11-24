import { auth } from "@/lib/auth";
import { Env } from "@/types/server";
import { createMiddleware } from "hono/factory";

export const setupAuthMiddleware = createMiddleware<Env>(async (c, next) => {
  c.set("auth", auth);

  await next();
});
