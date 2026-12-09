"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getWords, type GetWordsParams } from "../../_apis/word.api";
import { WORD_STALE_TIME, wordQueryKeys } from "../word-query-keys";
import { WORD_PAGE_SIZE, type WordFilters } from "../word-utils";

/** URL 필터(useWordFilters)를 API 요청 파라미터로 변환한다. */
export const toGetWordsParams = ({
  q,
  tags,
  sort,
  page,
}: WordFilters): GetWordsParams => ({
  q: q.trim() || undefined,
  tag: tags.length > 0 ? tags : undefined,
  sort,
  page,
  limit: WORD_PAGE_SIZE,
});

/** 페이지·필터 전환 중에는 이전 결과를 유지해 화면이 깜빡이지 않게 한다. */
export function useWordsQuery(filters: WordFilters) {
  const params = toGetWordsParams(filters);

  return useQuery({
    queryKey: wordQueryKeys.list(params),
    queryFn: () => getWords(params),
    placeholderData: keepPreviousData,
    staleTime: WORD_STALE_TIME,
  });
}
