import z from "zod";
import {
  ReviewCompleteResponseDataSchema,
  SuccessResponseSchema,
} from "./common.schema";

export const PostReviewNoteCompleteResponseDataSchema =
  ReviewCompleteResponseDataSchema;

export const PostReviewNoteCompleteResponseSchema = SuccessResponseSchema.extend({
  data: PostReviewNoteCompleteResponseDataSchema,
});

export type PostReviewNoteCompleteResponseDto = z.infer<
  typeof PostReviewNoteCompleteResponseSchema
>;
