import { RESPONSE_STATUS } from "@/constants/response-status";
import { Env } from "@/types/server";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { CommonHttpException } from "./common-http-exception";

export const globalExceptionHandler = (
  error: HTTPException | Error,
  c: Context<Env>,
) => {
  const statusCode = error instanceof HTTPException ? error.status : 500;
  const log = c.var.logger;
  const logContext = {
    status: statusCode,
    method: c.req.method,
    path: c.req.path,
    ...(error instanceof CommonHttpException ? { code: error.code } : {}),
  };

  if (statusCode >= 500) {
    log.error({ ...logContext, err: error }, "request failed");
  } else {
    log.info(logContext, "request rejected");
  }

  if (error instanceof CommonHttpException) {
    return c.json(
      {
        success: false,
        code: error.code,
        message: error.message,
      },
      error.status,
    );
  }

  if (error instanceof HTTPException) {
    if (error.status === 400 || error.status === 401) {
      const status =
        error.status === 400
          ? RESPONSE_STATUS.INVALID_REQUEST_FORMAT
          : RESPONSE_STATUS.INVALID_SESSION;
      return c.json(
        {
          success: false,
          code: status.code,
          message: status.message,
        },
        error.status,
      );
    }
    return error.getResponse();
  }

  return c.json(
    {
      success: false,
      code: RESPONSE_STATUS.INTERNAL_SERVER_ERROR.code,
      message: RESPONSE_STATUS.INTERNAL_SERVER_ERROR.message,
    },
    500,
  );
};
