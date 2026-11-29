import z from "zod";
import { ReviewWordItemSchema, SuccessResponseSchema } from "./common.schema";

export const GetReviewWordsResponseDataSchema = z.object({
  items: z.array(ReviewWordItemSchema),
});

export const GetReviewWordsResponseSchema = SuccessResponseSchema.extend({
  data: GetReviewWordsResponseDataSchema,
});

export type GetReviewWordsResponseDto = z.infer<
  typeof GetReviewWordsResponseSchema
>;
