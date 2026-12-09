"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  DEFAULT_WORD_SORT,
  isWordSort,
  parsePage,
  type WordFilters,
  type WordSort,
} from "../word-utils";

type HistoryMode = "push" | "replace";

type QueryChanges = Partial<{
  q: string | null;
  tag: string[] | null;
  sort: WordSort | null;
  page: string | null;
}>;

/**
 * 검색어·태그·정렬·페이지를 URL 쿼리(?q=&tag=&tag=&sort=&page=)로 관리한다.
 * 서버 연동 시 같은 쿼리를 그대로 API 요청 파라미터로 넘기면 된다.
 * 검색 조건이 바뀌면 page 는 1로 돌아간다.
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
      page: parsePage(searchParams.get("page")),
    };
  }, [searchParams]);

  const updateParams = useCallback(
    (changes: QueryChanges, history: HistoryMode = "replace") => {
      const params = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(changes)) {
        if (value === undefined) continue;
        if (typeof value === "string") {
          params.set(key, value);
          continue;
        }

        params.delete(key);

        for (const tag of value ?? []) params.append(key, tag);
      }

      // 검색어(q), 태그(tag), 정렬(sort)이 바뀌면 목록을 첫 페이지(1페이지) 이동
      if ("q" in changes || "tag" in changes || "sort" in changes) {
        params.delete("page");
      }

      const qs = params.toString();
      const href = qs ? `${pathname}?${qs}` : pathname;
      router[history](href, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  const setQuery = useCallback(
    (q: string) => updateParams({ q: q.trim() ? q : null }),
    [updateParams],
  );

  const toggleTag = useCallback(
    (tag: string) => {
      const currentTags = searchParams.getAll("tag");
      const nextTags = currentTags.includes(tag)
        ? currentTags.filter((currentTag) => currentTag !== tag)
        : [...currentTags, tag];

      updateParams({ tag: nextTags });
    },
    [searchParams, updateParams],
  );

  const clearTags = useCallback(
    () => updateParams({ tag: null }),
    [updateParams],
  );

  const setSort = useCallback(
    (sort: WordSort) =>
      updateParams({ sort: sort === DEFAULT_WORD_SORT ? null : sort }),
    [updateParams],
  );

  const clearAll = useCallback(
    () => updateParams({ q: null, tag: null }),
    [updateParams],
  );

  /**
   * 페이지 이동은 뒤로 가기로 돌아올 수 있게 history 에 쌓는다.
   * 범위 밖 페이지 보정처럼 사용자 이동이 아닌 경우에는 replace 로 넘긴다.
   */
  const setPage = useCallback(
    (page: number, history: HistoryMode = "push") =>
      updateParams({ page: page <= 1 ? null : String(page) }, history),
    [updateParams],
  );

  const isFiltering = filters.q.trim() !== "" || filters.tags.length > 0;

  return {
    filters,
    isFiltering,
    setQuery,
    toggleTag,
    clearTags,
    setSort,
    setPage,
    clearAll,
  };
}
