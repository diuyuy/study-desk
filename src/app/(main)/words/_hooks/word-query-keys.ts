import type { GetWordsParams } from "../_apis/word.api";

/** 단어 관련 쿼리 키. 상위 키로 invalidate 하면 하위 쿼리가 모두 갱신된다. */
/** 단어 데이터는 본인만 수정하고 변경 시 invalidate 하므로 길게 캐시한다. */
export const WORD_STALE_TIME = 5 * 60 * 1000;

export const wordQueryKeys = {
  all: ["words"] as const,
  lists: () => [...wordQueryKeys.all, "list"] as const,
  list: (params: GetWordsParams) =>
    [...wordQueryKeys.lists(), params] as const,
  tags: () => [...wordQueryKeys.all, "tags"] as const,
};
