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

/** 평가 버튼에서 다음 권장 간격을 미리 계산하기 위한 SM-2 상태. 새 단어는 null. */
export const ReviewWordCardStateSchema = z.object({
  easeFactor: z.number(),
  intervalDays: z.number(),
  repetitions: z.number().int(),
});

export const ReviewWordCardSchema = WordSchema.extend({
  reviewState: ReviewWordCardStateSchema.nullable(),
});

export const GetReviewWordCardsResponseDataSchema = z.object({
  items: z.array(ReviewWordCardSchema),
});

export const GetReviewWordCardsResponseSchema = SuccessResponseSchema.extend({
  data: GetReviewWordCardsResponseDataSchema,
});

export type GetReviewWordCardsQueryDto = z.infer<
  typeof GetReviewWordCardsQuerySchema
>;
export type ReviewWordCardDto = z.infer<typeof ReviewWordCardSchema>;
export type GetReviewWordCardsResponseDto = z.infer<
  typeof GetReviewWordCardsResponseSchema
>;
