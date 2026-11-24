import Link from "next/link";
import type { ReactNode } from "react";

type AuthShellProps = {
  title: string;
  description: string;
  /** 카드 아래에 표시할 보조 영역 (다른 인증 페이지로 가는 링크 등) */
  footer?: ReactNode;
  children: ReactNode;
};

/** 로그인/회원가입 화면이 공유하는 레이아웃: 로고 + 제목 + 종이 카드 */
export function AuthShell({ title, description, footer, children }: AuthShellProps) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12 sm:py-16">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <header className="flex flex-col items-center gap-3 text-center">
          <Link
            href="/"
            className="font-display text-h4 font-semibold tracking-tight text-foreground"
          >
            <span className="marker">Study</span> Desk
          </Link>
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-h3 font-semibold">{title}</h1>
            <p className="text-small text-foreground-muted">{description}</p>
          </div>
        </header>

        <div className="rounded-card border border-border bg-surface p-6 shadow-sheet sm:p-8">
          {children}
        </div>

        {footer && (
          <p className="text-center text-small text-foreground-muted">{footer}</p>
        )}
      </div>
    </main>
  );
}

export function AuthLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="font-medium text-interactive underline-offset-4 hover:text-interactive-hover hover:underline"
    >
      {children}
    </Link>
  );
}

export function AuthDivider() {
  return (
    <div className="flex items-center gap-3" role="separator">
      <span aria-hidden className="h-px flex-1 bg-border" />
      <span className="text-caption text-foreground-subtle">또는</span>
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-control bg-danger-wash px-3 py-2 text-small text-danger"
    >
      {message}
    </p>
  );
}
