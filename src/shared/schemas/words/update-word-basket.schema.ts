import z from "zod";
import { SuccessResponseSchema, WordIdParamSchema } from "./common.schema";

export const UpdateWordBasketRequestSchema = z.object({
  inBasket: z.boolean(),
});

export const UpdateWordBasketResponseDataSchema = WordIdParamSchema.extend({
  inBasket: z.boolean(),
});

export const UpdateWordBasketResponseSchema = SuccessResponseSchema.extend({
  data: UpdateWordBasketResponseDataSchema,
});

export type UpdateWordBasketRequestDto = z.infer<
  typeof UpdateWordBasketRequestSchema
>;
export type UpdateWordBasketResponseDto = z.infer<
  typeof UpdateWordBasketResponseSchema
>;
