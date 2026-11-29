import z from "zod";
import {
  FolderNameSchema,
  FolderSchema,
  SuccessResponseSchema,
} from "./common.schema";

export const RenameFolderRequestSchema = z.object({
  name: FolderNameSchema,
});

export const RenameFolderResponseSchema = SuccessResponseSchema.extend({
  data: FolderSchema,
});

export type RenameFolderRequestDto = z.infer<typeof RenameFolderRequestSchema>;
export type RenameFolderResponseDto = z.infer<typeof RenameFolderResponseSchema>;
