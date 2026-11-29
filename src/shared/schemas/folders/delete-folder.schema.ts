import z from "zod";
import { FolderIdParamSchema, SuccessResponseSchema } from "./common.schema";

export const DeleteFolderResponseDataSchema = FolderIdParamSchema.extend({
  // 함께 삭제된 하위 폴더 ID (삭제 대상 폴더 자신은 제외).
  deletedFolderIds: z.array(z.uuid()),
  deletedNoteIds: z.array(z.uuid()),
});

export const DeleteFolderResponseSchema = SuccessResponseSchema.extend({
  data: DeleteFolderResponseDataSchema,
});

export type DeleteFolderResponseDto = z.infer<typeof DeleteFolderResponseSchema>;
