import { RESPONSE_STATUS } from "@/constants/response-status";
import { createSuccessResponse } from "@/server/common/utils/response-utils";
import { zodValidationHook } from "@/server/common/utils/zod-validation-hook";
import {
  GetReviewListQuerySchema,
  GetReviewWordCardsQuerySchema,
  GetReviewWordListQuerySchema,
  IdParamSchema,
  PostReviewWordCompleteRequestSchema,
} from "@/shared/schemas/reviews";
import type { Env } from "@/types/server";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { reviewGuard } from "./guards/review.guard";
import * as reviewService from "./services/review.service";

const reviewRoute = new Hono<Env>();

type ReviewListQuery = { source: string; preset?: string; timezone?: string };

function isValidPresetTimezone(query: ReviewListQuery) {
  if (query.source !== "preset" || query.preset !== "week") return true;
  if (!query.timezone || !/^[A-Za-z]/.test(query.timezone)) return false;

  try {
    new Intl.DateTimeFormat("en", { timeZone: query.timezone });
    return true;
  } catch {
    return false;
  }
}

const timezoneRefinement = {
  path: ["timezone"],
  message: "유효한 IANA 타임존을 입력해주세요.",
};

const reviewListQuerySchema = GetReviewListQuerySchema.refine(
  isValidPresetTimezone,
  timezoneRefinement,
);

const reviewWordListQuerySchema = GetReviewWordListQuerySchema.refine(
  isValidPresetTimezone,
  timezoneRefinement,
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
  zValidator("query", reviewWordListQuerySchema, zodValidationHook),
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
    const result = await reviewService.completeNoteReview(
      c.var.db,
      c.var.user.id,
      id,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

reviewRoute.post(
  "/words/:id/complete",
  zValidator("param", IdParamSchema, zodValidationHook),
  zValidator("json", PostReviewWordCompleteRequestSchema, zodValidationHook),
  reviewGuard("word"),
  async (c) => {
    const { id } = c.req.valid("param");
    const body = c.req.valid("json");
    const result = await reviewService.completeWordReview(
      c.var.db,
      c.var.user.id,
      id,
      body,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK, result), 200);
  },
);

export default reviewRoute;
