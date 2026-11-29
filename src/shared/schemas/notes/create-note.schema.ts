import z from "zod";
import {
  EMPTY_NOTE_CONTENT,
  NoteContentSchema,
  NoteFolderIdSchema,
  NoteSchema,
  NoteTitleSchema,
  SuccessResponseSchema,
} from "./common.schema";

export const CreateNoteRequestSchema = z.object({
  folderId: NoteFolderIdSchema,
  title: NoteTitleSchema.default(""),
  content: NoteContentSchema.default(() => structuredClone(EMPTY_NOTE_CONTENT)),
});

export const CreateNoteResponseSchema = SuccessResponseSchema.extend({
  data: NoteSchema,
});

export type CreateNoteRequestDto = z.infer<typeof CreateNoteRequestSchema>;
export type CreateNoteResponseDto = z.infer<typeof CreateNoteResponseSchema>;
