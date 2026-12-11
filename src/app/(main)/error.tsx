"use client";

import { ErrorFallback } from "../_components/error-fallback";

/**
 * 앱 셸(사이드바, 하단 탭바) 은 그대로 두고 <main> 콘텐츠 영역만 에러 화면으로 바꾼다.
 * 그래서 에러가 나도 다른 메뉴로 바로 이동할 수 있다.
 */
export default function MainError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <ErrorFallback
      error={error}
      retry={retry}
      homeHref="/notes"
      homeLabel="노트로 이동"
    />
  );
}
