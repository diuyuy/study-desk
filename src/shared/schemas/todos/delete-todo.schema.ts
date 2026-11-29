import type z from "zod";
import { SuccessResponseSchema, TodoIdParamSchema } from "./common.schema";

export const DeleteTodoResponseDataSchema = TodoIdParamSchema;

export const DeleteTodoResponseSchema = SuccessResponseSchema.extend({
  data: DeleteTodoResponseDataSchema,
});

export type DeleteTodoResponseDto = z.infer<typeof DeleteTodoResponseSchema>;
