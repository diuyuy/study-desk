import { RESPONSE_STATUS } from "@/constants/response-status";
import type { Env } from "@/types/server";
import type { Context } from "hono";

export const zodValidationHook = (
  result: { success: true } | { success: false; error: unknown },
  c: Context,
) => {
  if (!result.success) {
    const logger: Env["Variables"]["logger"] | undefined = c.var.logger;
    logger?.error({ error: result.error }, "요청 스키마 오류");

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
