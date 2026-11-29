import z from "zod";
import {
  ReviewCompleteResponseDataSchema,
  SuccessResponseSchema,
} from "./common.schema";

export const PostReviewWordCompleteResponseDataSchema =
  ReviewCompleteResponseDataSchema;

export const PostReviewWordCompleteResponseSchema = SuccessResponseSchema.extend({
  data: PostReviewWordCompleteResponseDataSchema,
});

export type PostReviewWordCompleteResponseDto = z.infer<
  typeof PostReviewWordCompleteResponseSchema
>;
