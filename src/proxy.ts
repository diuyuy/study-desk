import { getSessionCookie } from "better-auth/cookies";
import { NextRequest, NextResponse } from "next/server";

export async function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  if (request.nextUrl.pathname === "/") {
    return NextResponse.redirect(new URL("/words", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/((?!api|_next|_vercel|sign-in|sign-up|.*\\..*).*)",
};
