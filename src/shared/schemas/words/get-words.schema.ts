import z from "zod";
import {
  PageInfoSchema,
  SuccessResponseSchema,
  WordSchema,
  WordTagInputSchema,
} from "./common.schema";

export const WordSortSchema = z.enum([
  "recent",
  "updated",
  "alpha",
  "recommended",
  "review",
]);

const RepeatedTagQuerySchema = z.preprocess(
  (value) => (typeof value === "string" ? [value] : value),
  z.array(WordTagInputSchema),
);

export const GetWordsQuerySchema = z.object({
  q: z.string().trim().max(100000).optional(),
  tag: RepeatedTagQuerySchema.optional(),
  sort: WordSortSchema.default("recent"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
});

export const GetWordsResponseDataSchema = z.object({
  totalCount: z.number().int().nonnegative(),
  matchedCount: z.number().int().nonnegative(),
  items: z.array(WordSchema),
  pageInfo: PageInfoSchema,
});

export const GetWordsResponseSchema = SuccessResponseSchema.extend({
  data: GetWordsResponseDataSchema,
});

export type GetWordsQueryDto = z.infer<typeof GetWordsQuerySchema>;
export type GetWordsResponseDto = z.infer<typeof GetWordsResponseSchema>;
