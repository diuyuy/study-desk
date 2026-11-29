import z from "zod";
import { SuccessResponseSchema } from "./common.schema";

export const DeleteCompletedTodosResponseDataSchema = z.object({
  deletedCount: z.number().int().nonnegative(),
});

export const DeleteCompletedTodosResponseSchema = SuccessResponseSchema.extend({
  data: DeleteCompletedTodosResponseDataSchema,
});

export type DeleteCompletedTodosResponseDto = z.infer<
  typeof DeleteCompletedTodosResponseSchema
>;
