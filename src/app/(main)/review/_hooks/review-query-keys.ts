import type {
  GetReviewListParams,
  GetReviewWordListParams,
} from "../_apis/review.api";

/** 복습 데이터는 본인만 수정하고 변경 시 캐시를 직접 갱신하므로 길게 캐시한다. */
export const REVIEW_STALE_TIME = 5 * 60 * 1000;

/** 복습 관련 쿼리 키. 상위 키로 invalidate 하면 하위 쿼리가 모두 갱신된다. */
export const reviewQueryKeys = {
  all: ["reviews"] as const,
  notes: () => [...reviewQueryKeys.all, "notes"] as const,
  noteList: (params: GetReviewListParams) =>
    [...reviewQueryKeys.notes(), params] as const,
  noteBasket: () => reviewQueryKeys.noteList({ source: "basket" }),
  words: () => [...reviewQueryKeys.all, "words"] as const,
  wordLists: () => [...reviewQueryKeys.words(), "list"] as const,
  wordList: (params: GetReviewWordListParams) =>
    [...reviewQueryKeys.wordLists(), params] as const,
  wordBasket: () => reviewQueryKeys.wordList({ source: "basket" }),
  wordCardsAll: () => [...reviewQueryKeys.words(), "cards"] as const,
  wordCards: (ids: string[]) =>
    [...reviewQueryKeys.wordCardsAll(), ids] as const,
};
