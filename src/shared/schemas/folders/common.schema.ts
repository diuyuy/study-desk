import z from "zod";

export {
  ErrorResponseSchema,
  SuccessReponseSchema as SuccessResponseSchema,
} from "@/shared/schemas/common.schema";

export const FolderIdParamSchema = z.object({
  id: z.uuid(),
});

// null이면 루트에 속한다.
export const ParentFolderIdSchema = z.uuid().nullable();

export const FolderNameSchema = z.string().trim().min(1).max(100000);

export const FolderSchema = z.object({
  id: z.uuid(),
  parentFolderId: ParentFolderIdSchema,
  name: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type FolderIdParamDto = z.infer<typeof FolderIdParamSchema>;
export type FolderDto = z.infer<typeof FolderSchema>;
