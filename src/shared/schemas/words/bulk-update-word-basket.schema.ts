import z from "zod";
import { SuccessResponseSchema, WordIdsSchema } from "./common.schema";

export const BulkUpdateWordBasketRequestSchema = z.object({
  ids: WordIdsSchema,
  inBasket: z.boolean(),
});

/** 실제로 변경된(본인 소유이면서 존재하던) 단어 ID 목록과 적용된 값 */
export const BulkUpdateWordBasketResponseDataSchema = z.object({
  ids: z.array(z.uuid()),
  inBasket: z.boolean(),
});

export const BulkUpdateWordBasketResponseSchema = SuccessResponseSchema.extend(
  {
    data: BulkUpdateWordBasketResponseDataSchema,
  },
);

export type BulkUpdateWordBasketRequestDto = z.infer<
  typeof BulkUpdateWordBasketRequestSchema
>;
export type BulkUpdateWordBasketResponseDto = z.infer<
  typeof BulkUpdateWordBasketResponseSchema
>;
