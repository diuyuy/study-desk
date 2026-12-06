import z from "zod";
import {
  ReviewCompleteResponseDataSchema,
  ReviewGradeSchema,
  SuccessResponseSchema,
} from "./common.schema";

export const PostReviewWordCompleteRequestSchema = z.object({
  grade: ReviewGradeSchema,
});

export const PostReviewWordCompleteResponseDataSchema =
  ReviewCompleteResponseDataSchema.extend({
    grade: ReviewGradeSchema,
    easeFactor: z.number(),
    intervalDays: z.number(),
    repetitions: z.number().int(),
    lapses: z.number().int(),
    reviewCount: z.number().int(),
  });

export const PostReviewWordCompleteResponseSchema = SuccessResponseSchema.extend({
  data: PostReviewWordCompleteResponseDataSchema,
});

export type PostReviewWordCompleteRequestDto = z.infer<
  typeof PostReviewWordCompleteRequestSchema
>;
export type PostReviewWordCompleteResponseDto = z.infer<
  typeof PostReviewWordCompleteResponseSchema
>;
