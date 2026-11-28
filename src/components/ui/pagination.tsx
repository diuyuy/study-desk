import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { Button, buttonStyles } from "./button";

type PageItem = number | "ellipsis-start" | "ellipsis-end";

/**
 * 첫·마지막 페이지와 현재 페이지 주변(siblings)만 보여주고 나머지는 … 로 줄인다.
 * 예) total=20, current=10 → 1 … 9 10 11 … 20
 */
export function getPageItems(
  current: number,
  total: number,
  siblings = 1,
): PageItem[] {
  // 1, …, 이웃들, 현재, 이웃들, …, total 을 모두 펼쳐도 될 만큼 적으면 그대로
  if (total <= siblings * 2 + 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const start = Math.max(2, current - siblings);
  const end = Math.min(total - 1, current + siblings);
  const items: PageItem[] = [1];

  // 생략되는 칸이 하나뿐이면 … 대신 그 숫자를 보여준다
  if (start === 3) items.push(2);
  else if (start > 3) items.push("ellipsis-start");

  for (let page = start; page <= end; page++) items.push(page);

  if (end === total - 2) items.push(total - 1);
  else if (end < total - 2) items.push("ellipsis-end");

  items.push(total);
  return items;
}

export type PaginationProps = Omit<ComponentProps<"nav">, "onChange"> & {
  /** 1부터 시작 */
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  siblings?: number;
};

/**
 * 페이지 번호 네비게이션.
 * sm 미만에서는 번호 목록 대신 "현재 / 전체" 만 보여준다.
 */
export function Pagination({
  page,
  totalPages,
  onPageChange,
  siblings = 1,
  className,
  "aria-label": ariaLabel = "페이지 이동",
  ...props
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const items = getPageItems(page, totalPages, siblings);

  return (
    <nav
      aria-label={ariaLabel}
      className={cn("flex items-center justify-center gap-1", className)}
      {...props}
    >
      <Button
        variant="ghost"
        size="icon"
        aria-label="이전 페이지"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft aria-hidden className="size-4" />
      </Button>

      <ul className="hidden items-center gap-1 sm:flex">
        {items.map((item) =>
          typeof item === "number" ? (
            <li key={item}>
              <button
                type="button"
                aria-current={item === page ? "page" : undefined}
                aria-label={`${item} 페이지`}
                onClick={() => onPageChange(item)}
                className={buttonStyles({
                  variant: item === page ? "primary" : "ghost",
                  size: "icon",
                  className: "tabular-nums",
                })}
              >
                {item}
              </button>
            </li>
          ) : (
            <li
              key={item}
              aria-hidden
              className="flex size-10 items-center justify-center text-small text-foreground-subtle"
            >
              …
            </li>
          ),
        )}
      </ul>

      <p className="px-3 text-small text-foreground-muted tabular-nums sm:hidden">
        <span className="font-medium text-foreground">{page}</span> /{" "}
        {totalPages}
      </p>

      <Button
        variant="ghost"
        size="icon"
        aria-label="다음 페이지"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight aria-hidden className="size-4" />
      </Button>
    </nav>
  );
}
