import z from "zod";

export {
  ErrorResponseSchema,
  SuccessReponseSchema as SuccessResponseSchema,
} from "@/shared/schemas/common.schema";

export const IdParamSchema = z.object({
  id: z.uuid(),
});

export const ReviewSourceSchema = z.enum(["oldest", "preset", "basket"]);
export const ReviewPresetSchema = z.enum(["week", "never", "month"]);
export const ReviewLimitSchema = z.coerce.number().int().min(1).max(50);

/** 프리셋과 바구니의 최대 반환 개수이자 카드 요청의 최대 ID 개수. */
export const REVIEW_LIST_MAX = 100;

export const GetReviewListQuerySchema = z.discriminatedUnion("source", [
  z.object({
    source: z.literal(ReviewSourceSchema.enum.oldest),
    limit: ReviewLimitSchema.default(5),
  }),
  z.object({
    source: z.literal(ReviewSourceSchema.enum.preset),
    preset: ReviewPresetSchema,
    timezone: z.string().max(100000).default("Asia/Seoul"),
  }),
  z.object({
    source: z.literal(ReviewSourceSchema.enum.basket),
  }),
]);

export const ReviewNoteItemSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  folderPath: z.array(z.string()),
  inBasket: z.boolean(),
  createdAt: z.iso.datetime(),
  lastReviewedAt: z.iso.datetime().nullable(),
});

export const ReviewWordItemSchema = z.object({
  id: z.uuid(),
  term: z.string(),
  meaning: z.string(),
  inBasket: z.boolean(),
  createdAt: z.iso.datetime(),
  lastReviewedAt: z.iso.datetime().nullable(),
});

export const ReviewCompleteResponseDataSchema = IdParamSchema.extend({
  lastReviewedAt: z.iso.datetime(),
});

export type IdParamDto = z.infer<typeof IdParamSchema>;
export type ReviewSourceDto = z.infer<typeof ReviewSourceSchema>;
export type ReviewPresetDto = z.infer<typeof ReviewPresetSchema>;
export type GetReviewListQueryDto = z.infer<typeof GetReviewListQuerySchema>;
export type ReviewNoteItemDto = z.infer<typeof ReviewNoteItemSchema>;
export type ReviewWordItemDto = z.infer<typeof ReviewWordItemSchema>;
