import z from "zod";
import { BatchEntryIdsSchema } from "./batch-move-entries.schema";
import { SuccessResponseSchema } from "./common.schema";

export const BatchDeleteEntriesRequestSchema = BatchEntryIdsSchema;

export const BatchDeleteEntriesResponseDataSchema = z.object({
  // 선택한 항목과 함께 삭제된 하위 폴더·노트까지 모두 담는다.
  deletedFolderIds: z.array(z.uuid()),
  deletedNoteIds: z.array(z.uuid()),
});

export const BatchDeleteEntriesResponseSchema = SuccessResponseSchema.extend({
  data: BatchDeleteEntriesResponseDataSchema,
});

export type BatchDeleteEntriesRequestDto = z.infer<
  typeof BatchDeleteEntriesRequestSchema
>;
export type BatchDeleteEntriesResponseDto = z.infer<
  typeof BatchDeleteEntriesResponseSchema
>;
