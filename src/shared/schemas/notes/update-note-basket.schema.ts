import z from "zod";
import { NoteIdParamSchema, SuccessResponseSchema } from "./common.schema";

export const UpdateNoteBasketRequestSchema = z.object({
  inBasket: z.boolean(),
});

export const UpdateNoteBasketResponseDataSchema = NoteIdParamSchema.extend({
  inBasket: z.boolean(),
});

export const UpdateNoteBasketResponseSchema = SuccessResponseSchema.extend({
  data: UpdateNoteBasketResponseDataSchema,
});

export type UpdateNoteBasketRequestDto = z.infer<
  typeof UpdateNoteBasketRequestSchema
>;
export type UpdateNoteBasketResponseDto = z.infer<
  typeof UpdateNoteBasketResponseSchema
>;
