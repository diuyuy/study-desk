import { getSessionCookie } from "better-auth/cookies";
import { NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  return NextResponse.next();
}

export const config = {
  // "/"(랜딩), 인증 페이지, API, 정적 파일은 proxy 를 거치지 않는다.
  // 끝을 `.+` 로 두어 빈 경로("/")는 매칭되지 않게 한다.
  matcher: "/((?!api|_next|_vercel|sign-in|sign-up|.*\\..*).+)",
};
