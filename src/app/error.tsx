"use client";

import { ErrorFallback } from "./_components/error-fallback";

/**
 * 루트 layout 아래(모든 route group 의 page, 하위 layout) 에서 난 에러를 받는다.
 * 루트 layout 자체의 에러는 global-error.tsx 가 처리한다.
 */
export default function RootError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <ErrorFallback error={error} retry={retry} />;
}
