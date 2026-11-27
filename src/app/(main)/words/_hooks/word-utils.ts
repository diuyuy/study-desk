import type { Word } from "../_components/mock-words";

export const WORD_SORTS = [
  { value: "recent", label: "최근 추가순" },
  { value: "updated", label: "최근 수정순" },
  { value: "alpha", label: "A → Z" },
  { value: "review", label: "복습 오래된 순" },
] as const;

export type WordSort = (typeof WORD_SORTS)[number]["value"];

export const DEFAULT_WORD_SORT: WordSort = "recent";

export function isWordSort(value: string | null): value is WordSort {
  return WORD_SORTS.some((s) => s.value === value);
}

export type WordFilters = {
  q: string;
  tags: string[];
  sort: WordSort;
};

const time = (iso: string | null) => (iso ? Date.parse(iso) : 0);

const comparators: Record<WordSort, (a: Word, b: Word) => number> = {
  recent: (a, b) => time(b.createdAt) - time(a.createdAt),
  updated: (a, b) => time(b.updatedAt) - time(a.updatedAt),
  alpha: (a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }),
  // 한 번도 복습하지 않은 단어(null)가 가장 먼저 온다
  review: (a, b) => time(a.lastReviewedAt) - time(b.lastReviewedAt),
};

/** 검색어는 단어·뜻에서 찾고, 태그는 하나라도 포함하면 통과 */
export function filterAndSortWords(
  words: Word[],
  { q, tags, sort }: WordFilters,
) {
  const query = q.trim().toLowerCase();

  return words
    .filter((w) => {
      if (
        query &&
        !w.term.toLowerCase().includes(query) &&
        !w.meaning.toLowerCase().includes(query)
      ) {
        return false;
      }
      if (tags.length > 0 && !tags.some((t) => w.tags.includes(t)))
        return false;
      return true;
    })
    .sort(comparators[sort]);
}

/** 사용 빈도가 높은 태그부터 */
export function collectTags(words: Word[]) {
  const counts = new Map<string, number>();
  for (const w of words) {
    for (const t of w.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko"))
    .map(([tag]) => tag);
}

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
