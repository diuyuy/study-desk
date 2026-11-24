import { db } from "@/db/db";
import { Env } from "@/types/server";
import { createMiddleware } from "hono/factory";

export const setupDBMiddleware = createMiddleware<Env>(async (c, next) => {
  c.set("db", db);

  await next();
});
