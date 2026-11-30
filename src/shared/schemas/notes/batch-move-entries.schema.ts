import z from "zod";
import { FolderSchema } from "@/shared/schemas/folders/common.schema";
import { NoteFolderIdSchema, SuccessResponseSchema } from "./common.schema";

/** 한 번에 다룰 수 있는 노트·폴더 수 (각각) */
export const BATCH_ENTRY_LIMIT = 500;

/** 탐색기에서 여러 항목을 고를 때 쓰는 노트·폴더 id 목록 */
const BatchEntryIdsShape = z.object({
  noteIds: z.array(z.uuid()).max(BATCH_ENTRY_LIMIT),
  folderIds: z.array(z.uuid()).max(BATCH_ENTRY_LIMIT),
});

const hasEntries = ({
  noteIds,
  folderIds,
}: z.infer<typeof BatchEntryIdsShape>) => noteIds.length + folderIds.length > 0;

const EMPTY_ENTRIES_MESSAGE = "노트나 폴더를 1개 이상 선택해야 합니다.";

/** 노트·폴더 id 를 합쳐 1개 이상이어야 한다. */
export const BatchEntryIdsSchema = BatchEntryIdsShape.refine(hasEntries, {
  message: EMPTY_ENTRIES_MESSAGE,
});

export const BatchMoveEntriesRequestSchema = BatchEntryIdsShape.extend({
  // null 이면 루트로 이동한다.
  targetFolderId: NoteFolderIdSchema,
}).refine(hasEntries, { message: EMPTY_ENTRIES_MESSAGE });

export const BatchMoveEntriesResponseDataSchema = z.object({
  // 실제로 위치가 바뀐 항목만 담는다. (이미 대상 폴더에 있던 항목, 함께 선택된 상위 폴더를 따라간 항목은 제외)
  notes: z.array(z.object({ id: z.uuid(), folderId: NoteFolderIdSchema })),
  folders: z.array(FolderSchema),
});

export const BatchMoveEntriesResponseSchema = SuccessResponseSchema.extend({
  data: BatchMoveEntriesResponseDataSchema,
});

export type BatchEntryIdsDto = z.infer<typeof BatchEntryIdsSchema>;
export type BatchMoveEntriesRequestDto = z.infer<
  typeof BatchMoveEntriesRequestSchema
>;
export type BatchMoveEntriesResponseDto = z.infer<
  typeof BatchMoveEntriesResponseSchema
>;
