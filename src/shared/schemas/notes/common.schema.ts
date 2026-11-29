import z from "zod";

export {
  ErrorResponseSchema,
  SuccessReponseSchema as SuccessResponseSchema,
} from "@/shared/schemas/common.schema";

export const NoteIdParamSchema = z.object({
  id: z.uuid(),
});

// null이면 루트에 속한다.
export const NoteFolderIdSchema = z.uuid().nullable();

export const NoteTitleSchema = z.string().trim().max(100000);

// Tiptap 문서의 확장 필드를 보존한다.
export const NoteContentSchema = z.looseObject({
  type: z.literal("doc"),
  content: z.array(z.record(z.string().max(100000), z.unknown())).optional(),
});

export type NoteContentDto = z.infer<typeof NoteContentSchema>;

export const EMPTY_NOTE_CONTENT = {
  type: "doc",
  content: [{ type: "paragraph" }],
} satisfies NoteContentDto;

export const NoteSummarySchema = z.object({
  id: z.uuid(),
  folderId: NoteFolderIdSchema,
  title: z.string(),
  inBasket: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  lastReviewedAt: z.iso.datetime().nullable(),
});

export const NoteSchema = NoteSummarySchema.extend({
  content: NoteContentSchema,
});

export type NoteIdParamDto = z.infer<typeof NoteIdParamSchema>;
export type NoteSummaryDto = z.infer<typeof NoteSummarySchema>;
export type NoteDto = z.infer<typeof NoteSchema>;
