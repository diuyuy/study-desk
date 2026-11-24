import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type CardVariant = "sheet" | "sunken" | "index";

const variants: Record<CardVariant, string> = {
  /** 기본: 책상 위에 놓인 흰 종이 */
  sheet: "border border-border bg-surface shadow-sheet",
  /** 책상 면에 붙은 영역 (칸반 컬럼, 보조 패널 등) */
  sunken: "bg-surface-sunken",
  /** 인덱스 카드: 빨간 머리선 + 괘선. 단어 카드, 플래시카드에 사용 */
  index: "index-card-rules border border-border bg-surface shadow-lifted",
};

export type CardProps = ComponentProps<"div"> & {
  variant?: CardVariant;
  /** 클릭 가능한 카드일 때 hover 상태를 표시 */
  interactive?: boolean;
};

export function Card({
  variant = "sheet",
  interactive = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "flex flex-col rounded-card text-foreground",
        variants[variant],
        interactive &&
          "cursor-pointer transition-[border-color,box-shadow] duration-[120ms] hover:border-border-strong hover:shadow-lifted",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col gap-1 px-5 pt-5", className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<"h3">) {
  return (
    <h3
      className={cn("font-display text-h4 font-semibold", className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn("text-small text-foreground-muted", className)}
      {...props}
    />
  );
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("px-5 py-4", className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "mt-auto flex items-center gap-2 border-t border-border px-5 py-3",
        className,
      )}
      {...props}
    />
  );
}
