import { Skeleton } from "@/components/ui";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { SignOutButton } from "./sign-out-button";

/*
 * 세션은 런타임 데이터라서 cacheComponents 환경에서는 <Suspense> 안에서만 읽을 수 있다.
 * 레이아웃의 나머지 부분은 정적 셸로 먼저 보내고, 이 영역만 스트리밍한다.
 */

async function getUserOrRedirect() {
  const session = await getSession();
  // 쿠키는 있지만 만료/폐기된 세션이면 proxy 를 통과하므로 여기서 한 번 더 걸러낸다
  if (!session) redirect("/sign-in");
  return session.user;
}

function Avatar({ name }: { name: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-interactive-wash font-display text-small font-semibold text-interactive"
    >
      {initial}
    </span>
  );
}

/** 데스크톱 사이드바 하단: 아바타 + 이름/이메일 + 로그아웃 (접히면 세로로 쌓음) */
export async function SidebarUser() {
  const user = await getUserOrRedirect();
  const displayName = user.name || user.email;

  return (
    <div className="flex items-center gap-2 sidebar-collapsed:flex-col">
      <Avatar name={displayName} />
      <div className="min-w-0 flex-1 sidebar-collapsed:sr-only">
        <p className="truncate text-small font-medium text-foreground">
          {displayName}
        </p>
        <p className="truncate text-caption text-foreground-muted">
          {user.email}
        </p>
      </div>
      <SignOutButton />
    </div>
  );
}

export function SidebarUserSkeleton() {
  return (
    <div
      aria-busy="true"
      className="flex items-center gap-2 sidebar-collapsed:flex-col"
    >
      <Skeleton className="size-8 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-1.5 sidebar-collapsed:hidden">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-32" />
      </div>
      <Skeleton className="size-10 shrink-0" />
    </div>
  );
}

/** 모바일 헤더 우측: 아바타 + 로그아웃 */
export async function HeaderUser() {
  const user = await getUserOrRedirect();

  return (
    <div className="flex items-center gap-1">
      <Avatar name={user.name || user.email} />
      <SignOutButton />
    </div>
  );
}

export function HeaderUserSkeleton() {
  return (
    <div aria-busy="true" className="flex items-center gap-1">
      <Skeleton className="size-8 rounded-full" />
      <Skeleton className="size-10" />
    </div>
  );
}
