import z from "zod";
import {
  NoteContentSchema,
  NoteSummarySchema,
  NoteTitleSchema,
  SuccessResponseSchema,
} from "./common.schema";

export const UpdateNoteRequestSchema = z
  .object({
    title: NoteTitleSchema,
    content: NoteContentSchema,
  })
  .partial()
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: "수정할 값이 없습니다.",
  });

export const UpdateNoteResponseSchema = SuccessResponseSchema.extend({
  data: NoteSummarySchema,
});

export type UpdateNoteRequestDto = z.infer<typeof UpdateNoteRequestSchema>;
export type UpdateNoteResponseDto = z.infer<typeof UpdateNoteResponseSchema>;
