import z from "zod";
import { SuccessResponseSchema, TodoSchema } from "./common.schema";

export const GetTodosResponseDataSchema = z.object({
  items: z.array(TodoSchema),
});

export const GetTodosResponseSchema = SuccessResponseSchema.extend({
  data: GetTodosResponseDataSchema,
});

export type GetTodosResponseDto = z.infer<typeof GetTodosResponseSchema>;
