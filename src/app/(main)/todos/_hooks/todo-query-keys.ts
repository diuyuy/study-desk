/** 할 일 관련 쿼리 키. 상위 키로 invalidate 하면 하위 쿼리가 모두 갱신된다. */
/** 할 일 데이터는 본인만 수정하고 변경 시 invalidate 하므로 길게 캐시한다. */
export const TODO_STALE_TIME = 5 * 60 * 1000;

export const todoQueryKeys = {
  all: ["todos"] as const,
  list: () => [...todoQueryKeys.all, "list"] as const,
};
