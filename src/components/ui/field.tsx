import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type FieldProps = {
  /** 연결할 입력 요소의 id */
  htmlFor: string;
  label: ReactNode;
  /** 선택 입력임을 표시 */
  optional?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  children: ReactNode;
};

/**
 * 라벨 + 입력 + 도움말/오류 묶음.
 * 입력 요소에는 aria-describedby={`${htmlFor}-message`} 를 지정하면 메시지가 읽힌다.
 */
export function Field({
  htmlFor,
  label,
  optional,
  hint,
  error,
  className,
  children,
}: FieldProps) {
  const message = error ?? hint;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="flex items-baseline gap-1.5 text-small font-medium text-foreground"
      >
        {label}
        {optional && (
          <span className="text-caption font-normal text-foreground-subtle">
            선택
          </span>
        )}
      </label>
      {children}
      {message && (
        <p
          id={`${htmlFor}-message`}
          className={cn(
            "text-caption",
            error ? "text-danger" : "text-foreground-muted",
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
}
