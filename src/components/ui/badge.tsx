import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "todo" | "progress" | "done" | "danger";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-surface-sunken text-foreground-muted",
  todo: "bg-status-todo-wash text-status-todo",
  progress: "bg-status-progress-wash text-status-progress",
  done: "bg-status-done-wash text-status-done",
  danger: "bg-danger-wash text-danger",
};

export type BadgeProps = ComponentProps<"span"> & {
  tone?: BadgeTone;
};

/** 상태 표시용 라벨 (읽기 전용) */
export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-control px-2 text-caption font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export type TagSize = "sm" | "md";

const tagSizes: Record<TagSize, string> = {
  sm: "h-6 px-2 text-caption",
  md: "h-7 px-2.5 text-small",
};

export type TagProps = ComponentProps<"button"> & {
  /** 필터 등으로 선택된 상태 — 형광펜이 칠해진다 */
  selected?: boolean;
  /** sm: 카드 안처럼 좁은 곳, md: 필터 바 */
  size?: TagSize;
};

/** 단어·노트에 붙는 사용자 태그. 클릭해서 필터로 쓸 수 있다. */
export function Tag({
  selected = false,
  size = "md",
  className,
  type = "button",
  ...props
}: TagProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex items-center rounded-control border transition-colors duration-[120ms]",
        tagSizes[size],
        selected
          ? "border-mark-strong bg-mark font-medium text-mark-foreground"
          : "border-border bg-surface text-foreground-muted hover:border-border-strong hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}
