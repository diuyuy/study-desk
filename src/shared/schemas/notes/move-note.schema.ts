import z from "zod";
import {
  NoteFolderIdSchema,
  NoteIdParamSchema,
  SuccessResponseSchema,
} from "./common.schema";

export const MoveNoteRequestSchema = z.object({
  folderId: NoteFolderIdSchema,
});

export const MoveNoteResponseDataSchema = NoteIdParamSchema.extend({
  folderId: NoteFolderIdSchema,
});

export const MoveNoteResponseSchema = SuccessResponseSchema.extend({
  data: MoveNoteResponseDataSchema,
});

export type MoveNoteRequestDto = z.infer<typeof MoveNoteRequestSchema>;
export type MoveNoteResponseDto = z.infer<typeof MoveNoteResponseSchema>;
