export const WORD_SORTS = [
  { value: "recent", label: "최근 추가순" },
  { value: "updated", label: "최근 수정순" },
  { value: "alpha", label: "A → Z" },
  { value: "recommended", label: "복습 추천 순" },
  { value: "review", label: "복습 오래된 순" },
] as const;

export type WordSort = (typeof WORD_SORTS)[number]["value"];

export const DEFAULT_WORD_SORT: WordSort = "recent";

/** 1·2·3·4열 그리드 모두에서 마지막 줄이 꽉 차도록 12의 배수 */
export const WORD_PAGE_SIZE = 24;

/** URL 의 page 값. 숫자가 아니거나 1 미만이면 1 */
export function parsePage(value: string | null) {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

export function isWordSort(value: string | null): value is WordSort {
  return WORD_SORTS.some((s) => s.value === value);
}

export type WordFilters = {
  q: string;
  tags: string[];
  sort: WordSort;
  /** 1부터 시작 */
  page: number;
};

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("ko-KR", {
  month: "numeric",
  day: "numeric",
});

/** 2026년 11월 24일 */
export function formatDate(iso: string) {
  return dateFormatter.format(new Date(iso));
}

/** 11. 24. */
export function formatShortDate(iso: string) {
  return shortDateFormatter.format(new Date(iso));
}
