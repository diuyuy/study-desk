import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/* =========================================================================
   Skeleton
   -------------------------------------------------------------------------
   불러오는 중인 콘텐츠의 자리를 잡아 두는 회색 블록.
   스켈레톤 자체는 스크린 리더에서 숨기고, 감싸는 영역에
   aria-busy 를 지정해 로딩 중임을 알린다.

   <div aria-busy="true">
     <Skeleton className="h-6 w-1/3" />
     <SkeletonText lines={3} />
   </div>
   ========================================================================= */

export type SkeletonProps = ComponentProps<"div">;

/** 크기·모양은 className 으로 지정한다 (예: "h-10 w-full", "size-8 rounded-full") */
export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden
      className={cn("skeleton rounded-control", className)}
      {...props}
    />
  );
}

export type SkeletonTextProps = ComponentProps<"div"> & {
  /** 줄 수. 마지막 줄은 짧게 그려 문단처럼 보이게 한다 */
  lines?: number;
  /** 줄 높이 클래스. 대체할 텍스트 크기에 맞춘다 */
  lineClassName?: string;
};

/** 본문 문단 자리 */
export function SkeletonText({
  lines = 3,
  lineClassName = "h-3.5",
  className,
  ...props
}: SkeletonTextProps) {
  return (
    <div
      aria-hidden
      className={cn("flex flex-col gap-2.5", className)}
      {...props}
    >
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className={cn(
            "skeleton rounded-control",
            lineClassName,
            lines > 1 && i === lines - 1 ? "w-3/5" : "w-full",
          )}
        />
      ))}
    </div>
  );
}
