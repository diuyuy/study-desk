"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  DEFAULT_WORD_SORT,
  isWordSort,
  type WordFilters,
  type WordSort,
} from "./word-utils";

/**
 * 검색어·태그·정렬을 URL 쿼리(?q=&tag=&tag=&sort=)로 관리한다.
 * 서버 연동 시 같은 쿼리를 그대로 API 요청 파라미터로 넘기면 된다.
 */
export function useWordFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters = useMemo<WordFilters>(() => {
    const sort = searchParams.get("sort");
    return {
      q: searchParams.get("q") ?? "",
      tags: searchParams.getAll("tag"),
      sort: isWordSort(sort) ? sort : DEFAULT_WORD_SORT,
    };
  }, [searchParams]);

  const update = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const params = new URLSearchParams(searchParams.toString());
      mutate(params);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  const setQuery = useCallback(
    (q: string) =>
      update((p) => {
        if (q.trim()) p.set("q", q);
        else p.delete("q");
      }),
    [update],
  );

  const toggleTag = useCallback(
    (tag: string) =>
      update((p) => {
        const current = p.getAll("tag");
        p.delete("tag");
        const next = current.includes(tag)
          ? current.filter((t) => t !== tag)
          : [...current, tag];
        next.forEach((t) => p.append("tag", t));
      }),
    [update],
  );

  const clearTags = useCallback(() => update((p) => p.delete("tag")), [update]);

  const setSort = useCallback(
    (sort: WordSort) =>
      update((p) => {
        if (sort === DEFAULT_WORD_SORT) p.delete("sort");
        else p.set("sort", sort);
      }),
    [update],
  );

  const clearAll = useCallback(
    () =>
      update((p) => {
        p.delete("q");
        p.delete("tag");
      }),
    [update],
  );

  const isFiltering = filters.q.trim() !== "" || filters.tags.length > 0;

  return {
    filters,
    isFiltering,
    setQuery,
    toggleTag,
    clearTags,
    setSort,
    clearAll,
  };
}
