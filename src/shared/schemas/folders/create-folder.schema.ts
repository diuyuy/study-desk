import z from "zod";
import {
  FolderNameSchema,
  FolderSchema,
  ParentFolderIdSchema,
  SuccessResponseSchema,
} from "./common.schema";

export const CreateFolderRequestSchema = z.object({
  parentFolderId: ParentFolderIdSchema,
  name: FolderNameSchema,
});

export const CreateFolderResponseSchema = SuccessResponseSchema.extend({
  data: FolderSchema,
});

export type CreateFolderRequestDto = z.infer<typeof CreateFolderRequestSchema>;
export type CreateFolderResponseDto = z.infer<typeof CreateFolderResponseSchema>;
