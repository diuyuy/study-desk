import z from "zod";
import {
  SuccessResponseSchema,
  TodoDescriptionSchema,
  TodoSchema,
  TodoStateSchema,
  TodoTitleSchema,
} from "./common.schema";

export const CreateTodoRequestSchema = z.object({
  title: TodoTitleSchema,
  description: TodoDescriptionSchema.default(null),
  state: TodoStateSchema.default("TODO"),
});

export const CreateTodoResponseSchema = SuccessResponseSchema.extend({
  data: TodoSchema,
});

export type CreateTodoRequestDto = z.infer<typeof CreateTodoRequestSchema>;
export type CreateTodoResponseDto = z.infer<typeof CreateTodoResponseSchema>;
