import { Skeleton } from "@/components/ui";

/** 첫 로딩(검색 파라미터 해석 전, 추후 데이터 요청 중) 자리 */
export function WordsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="단어 불러오는 중"
      className="flex flex-col gap-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-28" />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 sm:w-44" />
        </div>
        <div className="flex gap-2">
          {[12, 16, 14, 18, 14].map((w, i) => (
            <Skeleton
              key={i}
              className="h-7"
              style={{ width: `${w * 0.25}rem` }}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div
            key={i}
            className="flex min-h-[12.25rem] flex-col gap-3 rounded-card border border-border bg-surface p-5"
          >
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="h-4 w-3/5" />
            <div className="mt-auto flex gap-1.5">
              <Skeleton className="h-6 w-14" />
              <Skeleton className="h-6 w-12" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
