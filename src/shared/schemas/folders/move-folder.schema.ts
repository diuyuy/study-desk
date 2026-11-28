import z from "zod";
import {
  FolderSchema,
  ParentFolderIdSchema,
  SuccessResponseSchema,
} from "./common.schema";

export const MoveFolderRequestSchema = z.object({
  parentFolderId: ParentFolderIdSchema,
});

export const MoveFolderResponseSchema = SuccessResponseSchema.extend({
  data: FolderSchema,
});

export type MoveFolderRequestDto = z.infer<typeof MoveFolderRequestSchema>;
export type MoveFolderResponseDto = z.infer<typeof MoveFolderResponseSchema>;
