/** 노트·폴더 관련 쿼리 키. 상위 키로 invalidate 하면 하위 쿼리가 모두 갱신된다. */
/** 노트 데이터는 본인만 수정하고 변경 시 캐시를 직접 갱신하므로 길게 캐시한다. */
export const NOTE_STALE_TIME = 5 * 60 * 1000;

export const noteQueryKeys = {
  all: ["notes"] as const,
  /** 폴더·노트 요약 트리. 폴더 변경도 이 키를 갱신한다. */
  tree: () => [...noteQueryKeys.all, "tree"] as const,
  details: () => [...noteQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...noteQueryKeys.details(), id] as const,
};
