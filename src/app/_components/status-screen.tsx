import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type StatusScreenProps = {
  /** 상단의 작은 상태 코드 (예: "404", "ERROR") */
  code: string;
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  /** 버튼, 링크 영역 */
  actions: ReactNode;
  /** 카드 아래 작게 표시하는 보조 정보 (에러 ID 등) */
  footnote?: ReactNode;
  tone?: "danger" | "neutral";
};

/**
 * 에러, 404 같은 전체 화면 상태 안내.
 * Provider 나 훅에 의존하지 않아서 global-error(루트 layout 이 없는 상태) 에서도 렌더링할 수 있다.
 */
export function StatusScreen({
  code,
  icon: Icon,
  title,
  description,
  actions,
  footnote,
  tone = "neutral",
}: StatusScreenProps) {
  return (
    <section className="flex min-h-full flex-1 items-center justify-center px-5 py-16">
      <div className="w-full max-w-md">
        <div className="rounded-card border border-border bg-surface px-6 py-10 text-center shadow-sheet sm:px-10">
          <div
            aria-hidden
            className={cn(
              "mx-auto flex size-14 items-center justify-center rounded-full",
              tone === "danger"
                ? "bg-danger-wash text-danger"
                : "bg-interactive-wash text-interactive",
            )}
          >
            <Icon className="size-6" strokeWidth={1.75} />
          </div>

          <p className="mt-6 font-mono text-caption tracking-[0.2em] text-foreground-subtle uppercase">
            {code}
          </p>
          <h1 className="mt-2 font-display text-h3 font-semibold text-balance">
            {title}
          </h1>
          <div className="mt-3 text-body text-pretty text-foreground-muted">
            {description}
          </div>

          <div className="mt-8 flex flex-col-reverse justify-center gap-3 sm:flex-row">
            {actions}
          </div>
        </div>

        {footnote && (
          <div className="mt-4 text-center text-caption text-foreground-subtle">
            {footnote}
          </div>
        )}
      </div>
    </section>
  );
}
