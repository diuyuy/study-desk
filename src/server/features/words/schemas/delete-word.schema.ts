import type z from "zod";
import { SuccessResponseSchema, WordIdParamSchema } from "./common.schema";

export const DeleteWordResponseDataSchema = WordIdParamSchema;

export const DeleteWordResponseSchema = SuccessResponseSchema.extend({
  data: DeleteWordResponseDataSchema,
});

export type DeleteWordResponseDto = z.infer<typeof DeleteWordResponseSchema>;
