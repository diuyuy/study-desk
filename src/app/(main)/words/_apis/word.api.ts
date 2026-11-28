import type {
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
import type z from "zod";

const WORDS_API_URL = "/api/words";

// 요청 값은 서버에서 기본값/정규화가 적용되기 전의 입력 타입을 사용한다.
export type GetWordsParams = z.input<typeof GetWordsQuerySchema>;
export type CreateWordParams = z.input<typeof CreateWordRequestSchema>;
export type UpdateWordParams = z.input<typeof UpdateWordRequestSchema>;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const request = async <T extends { data?: unknown }>(
  url: string,
  init?: RequestInit,
): Promise<NonNullable<T["data"]>> => {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      body?.code ?? "UNKNOWN_ERROR",
      body?.message ?? "요청 처리 중 오류가 발생했습니다.",
    );
  }

  return (body as T).data as NonNullable<T["data"]>;
};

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
