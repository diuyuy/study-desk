"use client";

import { useEffect } from "react";
import { THEME_STORAGE_KEY } from "@/lib/theme-state";
import { ErrorFallback } from "./_components/error-fallback";
import { fontVariables } from "./fonts";
import "./globals.css";

/**
 * 루트 layout 자체에서 난 에러를 받는다. 루트 layout 을 통째로 대체하므로
 * <html>, <body>, 서체, 전역 CSS 를 여기서 직접 넣어야 한다.
 * QueryProvider, Toaster 도 없으니 그것들에 의존하는 컴포넌트는 쓰지 않는다.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  // 루트 layout 의 themeInitScript 가 없으므로 저장된 테마를 직접 반영한다
  useEffect(() => {
    try {
      const theme = localStorage.getItem(THEME_STORAGE_KEY);
      if (theme === "light" || theme === "dark") {
        document.documentElement.dataset.theme = theme;
      }
    } catch {
      // localStorage 접근이 막힌 환경이면 OS 테마를 따른다
    }
  }, []);

  return (
    <html
      lang="ko"
      className={`${fontVariables} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <title>오류가 발생했어요 | Study Desk</title>
        <ErrorFallback error={error} retry={retry} />
      </body>
    </html>
  );
}
