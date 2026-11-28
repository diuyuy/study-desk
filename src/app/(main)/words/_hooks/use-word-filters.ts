"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  DEFAULT_WORD_SORT,
  isWordSort,
  parsePage,
  WordFilters,
  WordSort,
} from "./word-utils";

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

  const update = useCallback(
    (
      mutate: (params: URLSearchParams) => void,
      { history = "replace" }: { history?: "push" | "replace" } = {},
    ) => {
      const params = new URLSearchParams(searchParams.toString());
      mutate(params);
      const qs = params.toString();
      const href = qs ? `${pathname}?${qs}` : pathname;
      router[history](href, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  /** 검색 조건 변경: 첫 페이지로 돌아간다 */
  const updateFilter = useCallback(
    (mutate: (params: URLSearchParams) => void) =>
      update((p) => {
        mutate(p);
        p.delete("page");
      }),
    [update],
  );

  const setQuery = useCallback(
    (q: string) =>
      updateFilter((p) => {
        if (q.trim()) p.set("q", q);
        else p.delete("q");
      }),
    [updateFilter],
  );

  const toggleTag = useCallback(
    (tag: string) =>
      updateFilter((p) => {
        const current = p.getAll("tag");
        p.delete("tag");
        const next = current.includes(tag)
          ? current.filter((t) => t !== tag)
          : [...current, tag];
        next.forEach((t) => p.append("tag", t));
      }),
    [updateFilter],
  );

  const clearTags = useCallback(
    () => updateFilter((p) => p.delete("tag")),
    [updateFilter],
  );

  const setSort = useCallback(
    (sort: WordSort) =>
      updateFilter((p) => {
        if (sort === DEFAULT_WORD_SORT) p.delete("sort");
        else p.set("sort", sort);
      }),
    [updateFilter],
  );

  const clearAll = useCallback(
    () =>
      updateFilter((p) => {
        p.delete("q");
        p.delete("tag");
      }),
    [updateFilter],
  );

  /**
   * 페이지 이동은 뒤로 가기로 돌아올 수 있게 history 에 쌓는다.
   * 범위 밖 페이지 보정처럼 사용자 이동이 아닌 경우에는 replace 로 넘긴다.
   */
  const setPage = useCallback(
    (page: number, history: "push" | "replace" = "push") =>
      update(
        (p) => {
          if (page <= 1) p.delete("page");
          else p.set("page", String(page));
        },
        { history },
      ),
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
    setPage,
    clearAll,
  };
}
