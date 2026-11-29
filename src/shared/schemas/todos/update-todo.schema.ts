import z from "zod";
import {
  SuccessResponseSchema,
  TodoDescriptionSchema,
  TodoSchema,
  TodoTitleSchema,
} from "./common.schema";

export const UpdateTodoRequestSchema = z
  .object({
    title: TodoTitleSchema.optional(),
    description: TodoDescriptionSchema.optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: "수정할 항목이 없습니다.",
  });

export const UpdateTodoResponseSchema = SuccessResponseSchema.extend({
  data: TodoSchema,
});

export type UpdateTodoRequestDto = z.infer<typeof UpdateTodoRequestSchema>;
export type UpdateTodoResponseDto = z.infer<typeof UpdateTodoResponseSchema>;
