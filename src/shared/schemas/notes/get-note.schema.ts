import type z from "zod";
import { NoteSchema, SuccessResponseSchema } from "./common.schema";

export const GetNoteResponseSchema = SuccessResponseSchema.extend({
  data: NoteSchema,
});

export type GetNoteResponseDto = z.infer<typeof GetNoteResponseSchema>;
