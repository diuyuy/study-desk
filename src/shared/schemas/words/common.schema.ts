import z from "zod";

export {
  ErrorResponseSchema,
  SuccessReponseSchema as SuccessResponseSchema,
} from "@/shared/schemas/common.schema";

export const PageInfoSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
});

export const WordIdParamSchema = z.object({
  id: z.uuid(),
});

// 한 페이지 최대 개수(100)만큼만 한 번에 처리한다. 중복 ID 는 제거한다.
export const WordIdsSchema = z
  .array(z.uuid())
  .min(1)
  .max(100)
  .transform((ids) => [...new Set(ids)]);

export const WordSchema = z.object({
  id: z.uuid(),
  term: z.string(),
  pronunciation: z.string().nullable(),
  meaning: z.string(),
  note: z.string().nullable(),
  tags: z.array(z.string()),
  inBasket: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  lastReviewedAt: z.iso.datetime().nullable(),
});

export const WordTagInputSchema = z.string().trim().min(1).max(100000);

const NullableTextSchema = z
  .string()
  .trim()
  .max(100000)
  .nullable()
  .transform((value) => value || null);

// 기본값은 생성 스키마에서만 설정해 수정 요청에서 생략한 필드를 유지한다.
export const WordInputBaseSchema = z.object({
  term: z.string().trim().min(1).max(100000),
  pronunciation: NullableTextSchema,
  meaning: z.string().trim().min(1).max(100000),
  note: NullableTextSchema,
  tags: z.array(WordTagInputSchema).transform((tags) => [...new Set(tags)]),
});

export type WordIdParamDto = z.infer<typeof WordIdParamSchema>;
export type WordDto = z.infer<typeof WordSchema>;
