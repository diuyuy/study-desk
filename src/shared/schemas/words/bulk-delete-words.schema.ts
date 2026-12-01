import z from "zod";
import { SuccessResponseSchema, WordIdsSchema } from "./common.schema";

export const BulkDeleteWordsRequestSchema = z.object({
  ids: WordIdsSchema,
});

/** 실제로 삭제된(본인 소유이면서 존재하던) 단어 ID 목록 */
export const BulkDeleteWordsResponseDataSchema = z.object({
  ids: z.array(z.uuid()),
});

export const BulkDeleteWordsResponseSchema = SuccessResponseSchema.extend({
  data: BulkDeleteWordsResponseDataSchema,
});

export type BulkDeleteWordsRequestDto = z.infer<
  typeof BulkDeleteWordsRequestSchema
>;
export type BulkDeleteWordsResponseDto = z.infer<
  typeof BulkDeleteWordsResponseSchema
>;
