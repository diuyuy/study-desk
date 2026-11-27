import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const fieldBase =
  "w-full rounded-control border bg-surface px-3 text-body text-foreground " +
  "placeholder:text-foreground-subtle transition-[border-color,box-shadow] duration-[120ms] " +
  "focus-visible:outline-none focus-visible:border-interactive focus-visible:ring-3 focus-visible:ring-interactive-wash " +
  "disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-foreground-subtle";

function stateClass(invalid?: boolean) {
  return invalid
    ? "border-danger focus-visible:border-danger focus-visible:ring-danger-wash"
    : "border-border-strong hover:border-foreground-subtle";
}

export type InputProps = ComponentProps<"input"> & {
  invalid?: boolean;
};

export function Input({ invalid, className, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(fieldBase, "h-10", stateClass(invalid), className)}
      {...props}
    />
  );
}

export type TextareaProps = ComponentProps<"textarea"> & {
  invalid?: boolean;
};

export function Textarea({
  invalid,
  className,
  rows = 4,
  ...props
}: TextareaProps) {
  return (
    <textarea
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(fieldBase, "resize-y py-2", stateClass(invalid), className)}
      {...props}
    />
  );
}
