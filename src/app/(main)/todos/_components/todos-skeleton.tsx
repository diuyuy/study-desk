import { Skeleton } from "@/components/ui";

/** 첫 로딩 자리. 헤더와 3열 칸반 모양을 흉내 낸다. */
export function TodosSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="할 일 불러오는 중"
      className="flex h-full flex-col gap-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-10 w-28" />
      </div>

      <Skeleton className="h-11 md:hidden" />

      <div className="flex min-h-0 flex-1 flex-col gap-3 md:grid md:grid-cols-3 md:gap-4">
        {[3, 2, 2].map((count, column) => (
          <div
            key={column}
            className="flex flex-col gap-2 rounded-card bg-surface-sunken p-3 max-md:flex-1 [&:not(:first-child)]:max-md:hidden"
          >
            <Skeleton className="mb-1 h-6 w-24" />
            {Array.from({ length: count }, (_, i) => (
              <div
                key={i}
                className="flex flex-col gap-2 rounded-card border border-border bg-surface px-4 py-3"
              >
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
