import z from "zod";
import { SuccessResponseSchema } from "./common.schema";

export const WordTagSchema = z.object({
  name: z.string(),
  wordCount: z.number().int().positive(),
});

export const GetWordTagsResponseDataSchema = z.object({
  items: z.array(WordTagSchema),
});

export const GetWordTagsResponseSchema = SuccessResponseSchema.extend({
  data: GetWordTagsResponseDataSchema,
});

export type GetWordTagsResponseDto = z.infer<typeof GetWordTagsResponseSchema>;
