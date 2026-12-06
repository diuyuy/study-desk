import type {
  GetReviewListQuerySchema,
  GetReviewWordListQuerySchema,
  GetReviewNotesResponseDto,
  GetReviewWordCardsResponseDto,
  GetReviewWordsResponseDto,
  PostReviewNoteCompleteResponseDto,
  PostReviewWordCompleteRequestDto,
  PostReviewWordCompleteResponseDto,
} from "@/shared/schemas/reviews";
import { request } from "@/lib/api-request";
import type z from "zod";

export { ApiError } from "@/lib/api-request";

const REVIEWS_API_URL = "/api/reviews";

// 요청 값은 서버에서 기본값/정규화가 적용되기 전의 입력 타입을 사용한다.
export type GetReviewListParams = z.input<typeof GetReviewListQuerySchema>;
export type GetReviewWordListParams = z.input<
  typeof GetReviewWordListQuerySchema
>;

const getBrowserTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

const toReviewListSearchParams = (
  params: GetReviewListParams | GetReviewWordListParams,
) => {
  const searchParams = new URLSearchParams({ source: params.source });

  switch (params.source) {
    case "oldest":
    case "recommended":
      if (params.limit !== undefined) {
        searchParams.set("limit", String(params.limit));
      }
      break;
    case "preset": {
      searchParams.set("preset", params.preset);
      const timezone = params.timezone ?? getBrowserTimezone();
      if (timezone) searchParams.set("timezone", timezone);
      break;
    }
    case "basket":
      break;
  }

  return searchParams.toString();
};

export const getReviewNotes = (params: GetReviewListParams) =>
  request<GetReviewNotesResponseDto>(
    `${REVIEWS_API_URL}/notes?${toReviewListSearchParams(params)}`,
  );

export const getReviewWords = (params: GetReviewWordListParams) =>
  request<GetReviewWordsResponseDto>(
    `${REVIEWS_API_URL}/words?${toReviewListSearchParams(params)}`,
  );

export const getReviewWordCards = (ids: string[]) => {
  const searchParams = new URLSearchParams({ ids: ids.join(",") });

  return request<GetReviewWordCardsResponseDto>(
    `${REVIEWS_API_URL}/words/cards?${searchParams.toString()}`,
  );
};

export const completeNoteReview = (id: string) =>
  request<PostReviewNoteCompleteResponseDto>(
    `${REVIEWS_API_URL}/notes/${id}/complete`,
    { method: "POST" },
  );

export type CompleteWordReviewParams = PostReviewWordCompleteRequestDto & {
  id: string;
};

export const completeWordReview = ({ id, grade }: CompleteWordReviewParams) =>
  request<PostReviewWordCompleteResponseDto>(
    `${REVIEWS_API_URL}/words/${id}/complete`,
    { method: "POST", body: JSON.stringify({ grade }) },
  );
