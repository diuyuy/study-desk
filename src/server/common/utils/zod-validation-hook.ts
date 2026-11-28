import { RESPONSE_STATUS } from "@/constants/response-status";
import { Env } from "@/types/server";
import type { Hook } from "@hono/zod-validator";
import type { Context } from "hono";
import type { ZodType } from "zod";

export const zodValidationHook = (
  result: Parameters<Hook<unknown, Env, string, "json", unknown, ZodType>>[0],
  c: Context<Env>,
) => {
  if (!result.success) {
    c.var.logger.error({ error: result.error }, "요청 스키마 오류");

    return c.json(
      {
        success: false,
        code: "REQUEST_VALIDATION_ERROR",
        message: RESPONSE_STATUS.INVALID_REQUEST_FORMAT.message,
      } as const,
      400,
    );
  }
};
