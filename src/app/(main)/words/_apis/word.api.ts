import type {
  BulkDeleteWordsRequestSchema,
  BulkDeleteWordsResponseDto,
  BulkUpdateWordBasketRequestSchema,
  BulkUpdateWordBasketResponseDto,
  CreateWordRequestSchema,
  CreateWordResponseDto,
  DeleteWordResponseDto,
  GetWordsQuerySchema,
  GetWordsResponseDto,
  GetWordTagsResponseDto,
  UpdateWordBasketRequestDto,
  UpdateWordBasketResponseDto,
  UpdateWordRequestSchema,
  UpdateWordResponseDto,
} from "@/shared/schemas/words";
import { request } from "@/lib/api-request";
import type z from "zod";

export { ApiError } from "@/lib/api-request";

const WORDS_API_URL = "/api/words";

// 요청 값은 서버에서 기본값/정규화가 적용되기 전의 입력 타입을 사용한다.
export type GetWordsParams = z.input<typeof GetWordsQuerySchema>;
export type CreateWordParams = z.input<typeof CreateWordRequestSchema>;
export type UpdateWordParams = z.input<typeof UpdateWordRequestSchema>;
export type BulkUpdateWordBasketParams = z.input<
  typeof BulkUpdateWordBasketRequestSchema
>;
export type BulkDeleteWordsParams = z.input<
  typeof BulkDeleteWordsRequestSchema
>;

const toSearchParams = ({ q, tag, sort, page, limit }: GetWordsParams) => {
  const params = new URLSearchParams();

  if (q) params.set("q", q);
  if (sort) params.set("sort", sort);
  if (page !== undefined) params.set("page", String(page));
  if (limit !== undefined) params.set("limit", String(limit));

  const tags = typeof tag === "string" ? [tag] : Array.isArray(tag) ? tag : [];
  for (const value of tags) {
    params.append("tag", String(value));
  }

  return params.toString();
};

export const getWords = (params: GetWordsParams = {}) => {
  const query = toSearchParams(params);

  return request<GetWordsResponseDto>(
    query ? `${WORDS_API_URL}?${query}` : WORDS_API_URL,
  );
};

export const getWordTags = () =>
  request<GetWordTagsResponseDto>(`${WORDS_API_URL}/tags`);

export const createWord = (dto: CreateWordParams) =>
  request<CreateWordResponseDto>(WORDS_API_URL, {
    method: "POST",
    body: JSON.stringify(dto),
  });

export const updateWord = (id: string, dto: UpdateWordParams) =>
  request<UpdateWordResponseDto>(`${WORDS_API_URL}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });

export const updateWordBasket = (id: string, dto: UpdateWordBasketRequestDto) =>
  request<UpdateWordBasketResponseDto>(`${WORDS_API_URL}/${id}/basket`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });

export const deleteWord = (id: string) =>
  request<DeleteWordResponseDto>(`${WORDS_API_URL}/${id}`, {
    method: "DELETE",
  });

export const bulkUpdateWordBasket = (dto: BulkUpdateWordBasketParams) =>
  request<BulkUpdateWordBasketResponseDto>(`${WORDS_API_URL}/basket`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });

export const bulkDeleteWords = (dto: BulkDeleteWordsParams) =>
  request<BulkDeleteWordsResponseDto>(`${WORDS_API_URL}/bulk-delete`, {
    method: "POST",
    body: JSON.stringify(dto),
  });
