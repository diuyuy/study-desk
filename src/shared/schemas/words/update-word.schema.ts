import type z from "zod";
import {
  SuccessResponseSchema,
  WordInputBaseSchema,
  WordSchema,
} from "./common.schema";

export const UpdateWordRequestSchema = WordInputBaseSchema.partial().refine(
  (body) => Object.values(body).some((value) => value !== undefined),
  { message: "수정할 값이 없습니다." },
);

export const UpdateWordResponseSchema = SuccessResponseSchema.extend({
  data: WordSchema,
});

export type UpdateWordRequestDto = z.infer<typeof UpdateWordRequestSchema>;
export type UpdateWordResponseDto = z.infer<typeof UpdateWordResponseSchema>;
