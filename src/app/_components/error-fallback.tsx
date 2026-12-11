"use client";

import { Button, buttonStyles } from "@/components/ui";
import { House, RotateCw, TriangleAlert } from "lucide-react";
import { StatusScreen } from "./status-screen";

type ErrorFallbackProps = {
  error: unknown;
  retry: () => void;
  /** 두 번째 버튼이 이동할 곳 */
  homeHref?: "/" | "/notes";
  homeLabel?: string;
};

/** 서버 컴포넌트 에러에 붙는 digest: 서버 로그에서 같은 에러를 찾는 ID */
function getErrorDigest(error: unknown) {
  if (
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string"
  ) {
    return error.digest;
  }
  return undefined;
}

/**
 * error.tsx / global-error.tsx 공용 에러 화면.
 * 홈 이동은 next/link 대신 <a> 로 전체 새로고침해서, 깨진 클라이언트 상태를 확실히 버린다.
 */
export function ErrorFallback({
  error,
  retry,
  homeHref = "/",
  homeLabel = "홈으로",
}: ErrorFallbackProps) {
  // useEffect(() => {
  // TODO: 에러 수집 서비스(Sentry 등)를 붙이면 여기서 전송
  //   console.error(error);
  // }, [error]);

  const digest = getErrorDigest(error);

  return (
    <StatusScreen
      tone="danger"
      code="Error"
      icon={TriangleAlert}
      title="문제가 생겼어요"
      description={
        <p>
          화면을 불러오는 중에 예상하지 못한 오류가 발생했어요.
          <br />
          잠시 후 다시 시도해 주세요.
        </p>
      }
      actions={
        <>
          <a href={homeHref} className={buttonStyles({ variant: "secondary" })}>
            <House className="size-4" aria-hidden />
            {homeLabel}
          </a>
          <Button onClick={() => retry()}>
            <RotateCw className="size-4" aria-hidden />
            다시 시도
          </Button>
        </>
      }
      footnote={
        digest && (
          <p>
            오류 ID <code className="font-mono select-all">{digest}</code>
          </p>
        )
      }
    />
  );
}
