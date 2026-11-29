import { auth } from "@/lib/auth.js";
import type { User } from "better-auth";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import pino from "pino";
import { DBType } from "./db-type.js";

export interface Env {
  Variables: {
    db: DBType;
    auth: typeof auth;
    user: User & {
      role: "user" | "admin";
    };
    logger: ReturnType<typeof pino>;
  };
}

export interface ResponseStatus {
  status: ContentfulStatusCode;
  code: string;
  message: string;
  description: string;
}
