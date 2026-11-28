import { RESPONSE_STATUS } from "@/constants/response-status";
import { createSuccessResponse } from "@/server/common/utils/response-utils";
import { zodValidationHook } from "@/server/common/utils/zod-validation-hook";
import type { Env } from "@/types/server";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { wordGuard } from "./guards/word.guard";
import {
  CreateWordRequestSchema,
  GetWordsQuerySchema,
  UpdateWordBasketRequestSchema,
  UpdateWordRequestSchema,
  WordIdParamSchema,
} from "@/shared/schemas/words";
import * as wordService from "./services/word.service";

const wordRoute = new Hono<Env>();

wordRoute.get(
  "/",
  zValidator("query", GetWordsQuerySchema, zodValidationHook),
  async (c) => {
    const query = c.req.valid("query");
    const result = await wordService.getWords(c.var.db, c.var.user.id, query);

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

wordRoute.get("/tags", async (c) => {
  const result = await wordService.getWordTags(c.var.db, c.var.user.id);

  return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
});

wordRoute.post(
  "/",
  zValidator("json", CreateWordRequestSchema, zodValidationHook),
  async (c) => {
    const dto = c.req.valid("json");
    const result = await wordService.createWord(c.var.db, c.var.user.id, dto);

    return c.json(createSuccessResponse(RESPONSE_STATUS.CREATED, result), 201);
  },
);

wordRoute.patch(
  "/:id",
  zValidator("param", WordIdParamSchema, zodValidationHook),
  zValidator("json", UpdateWordRequestSchema, zodValidationHook),
  wordGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const dto = c.req.valid("json");
    const result = await wordService.updateWord(
      c.var.db,
      c.var.user.id,
      id,
      dto,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

wordRoute.patch(
  "/:id/basket",
  zValidator("param", WordIdParamSchema, zodValidationHook),
  zValidator("json", UpdateWordBasketRequestSchema, zodValidationHook),
  wordGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const dto = c.req.valid("json");
    const result = await wordService.updateWordBasket(
      c.var.db,
      c.var.user.id,
      id,
      dto,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

wordRoute.delete(
  "/:id",
  zValidator("param", WordIdParamSchema, zodValidationHook),
  wordGuard,
  async (c) => {
    const { id } = c.req.valid("param");
    const result = await wordService.deleteWord(c.var.db, c.var.user.id, id);

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

export default wordRoute;
