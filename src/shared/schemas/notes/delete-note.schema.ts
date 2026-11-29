import type z from "zod";
import { NoteIdParamSchema, SuccessResponseSchema } from "./common.schema";

export const DeleteNoteResponseDataSchema = NoteIdParamSchema;

export const DeleteNoteResponseSchema = SuccessResponseSchema.extend({
  data: DeleteNoteResponseDataSchema,
});

export type DeleteNoteResponseDto = z.infer<typeof DeleteNoteResponseSchema>;
