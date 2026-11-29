import z from "zod";
import { ReviewNoteItemSchema, SuccessResponseSchema } from "./common.schema";

export const GetReviewNotesResponseDataSchema = z.object({
  items: z.array(ReviewNoteItemSchema),
});

export const GetReviewNotesResponseSchema = SuccessResponseSchema.extend({
  data: GetReviewNotesResponseDataSchema,
});

export type GetReviewNotesResponseDto = z.infer<
  typeof GetReviewNotesResponseSchema
>;
