import type z from "zod";
import {
  SuccessResponseSchema,
  WordInputBaseSchema,
  WordSchema,
} from "./common.schema";

export const CreateWordRequestSchema = WordInputBaseSchema.extend({
  pronunciation: WordInputBaseSchema.shape.pronunciation.default(null),
  note: WordInputBaseSchema.shape.note.default(null),
  tags: WordInputBaseSchema.shape.tags.default([]),
});

export const CreateWordResponseSchema = SuccessResponseSchema.extend({
  data: WordSchema,
});

export type CreateWordRequestDto = z.infer<typeof CreateWordRequestSchema>;
export type CreateWordResponseDto = z.infer<typeof CreateWordResponseSchema>;
