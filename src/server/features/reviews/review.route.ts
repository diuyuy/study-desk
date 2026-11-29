import { RESPONSE_STATUS } from "@/constants/response-status";
import { createSuccessResponse } from "@/server/common/utils/response-utils";
import { zodValidationHook } from "@/server/common/utils/zod-validation-hook";
import {
  GetReviewListQuerySchema,
  GetReviewWordCardsQuerySchema,
  IdParamSchema,
} from "@/shared/schemas/reviews";
import type { Env } from "@/types/server";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { reviewGuard } from "./guards/review.guard";
import * as reviewService from "./services/review.service";

const reviewRoute = new Hono<Env>();

const reviewListQuerySchema = GetReviewListQuerySchema.refine(
  (query) => {
    if (query.source !== "preset" || query.preset !== "week") return true;
    if (!/^[A-Za-z]/.test(query.timezone)) return false;

    try {
      new Intl.DateTimeFormat("en", { timeZone: query.timezone });
      return true;
    } catch {
      return false;
    }
  },
  { path: ["timezone"], message: "유효한 IANA 타임존을 입력해주세요." },
);

reviewRoute.get(
  "/notes",
  zValidator("query", reviewListQuerySchema, zodValidationHook),
  async (c) => {
    const query = c.req.valid("query");
    const result = await reviewService.getReviewNotes(
      c.var.db,
      c.var.user.id,
      query,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

reviewRoute.get(
  "/words",
  zValidator("query", reviewListQuerySchema, zodValidationHook),
  async (c) => {
    const query = c.req.valid("query");
    const result = await reviewService.getReviewWords(
      c.var.db,
      c.var.user.id,
      query,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

reviewRoute.get(
  "/words/cards",
  zValidator("query", GetReviewWordCardsQuerySchema, zodValidationHook),
  async (c) => {
    const query = c.req.valid("query");
    const result = await reviewService.getReviewWordCards(
      c.var.db,
      c.var.user.id,
      query,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

reviewRoute.post(
  "/notes/:id/complete",
  zValidator("param", IdParamSchema, zodValidationHook),
  reviewGuard("note"),
  async (c) => {
    const { id } = c.req.valid("param");
    const result = await reviewService.completeReview(
      c.var.db,
      c.var.user.id,
      "note",
      id,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

reviewRoute.post(
  "/words/:id/complete",
  zValidator("param", IdParamSchema, zodValidationHook),
  reviewGuard("word"),
  async (c) => {
    const { id } = c.req.valid("param");
    const result = await reviewService.completeReview(
      c.var.db,
      c.var.user.id,
      "word",
      id,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

export default reviewRoute;
