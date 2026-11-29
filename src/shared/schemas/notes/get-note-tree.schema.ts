import z from "zod";
import { FolderSchema } from "@/shared/schemas/folders/common.schema";
import { NoteSummarySchema, SuccessResponseSchema } from "./common.schema";

export const GetNoteTreeResponseDataSchema = z.object({
  folders: z.array(FolderSchema),
  notes: z.array(NoteSummarySchema),
});

export const GetNoteTreeResponseSchema = SuccessResponseSchema.extend({
  data: GetNoteTreeResponseDataSchema,
});

export type GetNoteTreeResponseDto = z.infer<typeof GetNoteTreeResponseSchema>;
