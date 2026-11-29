import { WordSchema } from "@/shared/schemas/words/common.schema";
import z from "zod";
import { REVIEW_LIST_MAX, SuccessResponseSchema } from "./common.schema";

export const GetReviewWordCardsQuerySchema = z.object({
  ids: z
    .string()
    .max(100000)
    .transform((value) => value.split(",").filter(Boolean))
    .pipe(z.array(z.uuid()).min(1).max(REVIEW_LIST_MAX))
    .transform((ids) => [...new Set(ids)]),
});

export const GetReviewWordCardsResponseDataSchema = z.object({
  items: z.array(WordSchema),
});

export const GetReviewWordCardsResponseSchema = SuccessResponseSchema.extend({
  data: GetReviewWordCardsResponseDataSchema,
});

export type GetReviewWordCardsQueryDto = z.infer<
  typeof GetReviewWordCardsQuerySchema
>;
export type GetReviewWordCardsResponseDto = z.infer<
  typeof GetReviewWordCardsResponseSchema
>;
