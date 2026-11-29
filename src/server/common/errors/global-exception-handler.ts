import { RESPONSE_STATUS } from "@/constants/response-status";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { CommonHttpException } from "./common-http-exception";

export const globalExceptionHandler = (
  error: HTTPException | Error,
  c: Context,
) => {
  if (error instanceof CommonHttpException) {
    console.error(error.message);
    return c.json(
      {
        success: false,
        code: error.code,
        message: error.message,
      },
      error.status,
    );
  }

  console.error(error);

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
