import z from "zod";
import {
  SuccessResponseSchema,
  TodoPositionSchema,
  TodoSchema,
  TodoStateSchema,
} from "./common.schema";

export const MoveTodoRequestSchema = z.object({
  state: TodoStateSchema,
  position: TodoPositionSchema,
});

export const MoveTodoResponseDataSchema = TodoSchema.pick({
  id: true,
  state: true,
  position: true,
  updatedAt: true,
});

export const MoveTodoResponseSchema = SuccessResponseSchema.extend({
  data: MoveTodoResponseDataSchema,
});

export type MoveTodoRequestDto = z.infer<typeof MoveTodoRequestSchema>;
export type MoveTodoResponseDto = z.infer<typeof MoveTodoResponseSchema>;
