import { Skeleton } from "@/components/ui";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { EllipsisVertical } from "lucide-react";
import { UserMenu } from "./user-menu";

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

/**
 * 데스크톱 사이드바 하단: 아바타 + 이름/이메일 + ⋮ 전체가 사용자 메뉴 트리거.
 * 사이드바가 접히면 아바타만 남긴다.
 */
export async function SidebarUser() {
  const user = await getUserOrRedirect();
  const displayName = user.name || user.email;

  return (
    // 사이드바 맨 아래라서 메뉴를 위로 연다
    <UserMenu
      side="top"
      align="start"
      className="w-full sidebar-collapsed:mx-auto sidebar-collapsed:w-auto"
    >
      <Avatar name={displayName} />
      <span className="min-w-0 flex-1 sidebar-collapsed:sr-only">
        <span className="block truncate text-small font-medium text-foreground">
          {displayName}
        </span>
        <span className="block truncate text-caption text-foreground-muted">
          {user.email}
        </span>
      </span>
      <EllipsisVertical
        aria-hidden
        className="size-4 shrink-0 text-foreground-muted sidebar-collapsed:hidden"
      />
    </UserMenu>
  );
}

export function SidebarUserSkeleton() {
  return (
    <div
      aria-busy="true"
      className="flex items-center gap-2 p-1 sidebar-collapsed:justify-center"
    >
      <Skeleton className="size-8 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-1.5 sidebar-collapsed:hidden">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3 w-32" />
      </div>
    </div>
  );
}

/** 모바일 헤더 우측: 아바타만 보이고, 누르면 사용자 메뉴가 열린다 */
export async function HeaderUser() {
  const user = await getUserOrRedirect();

  return (
    <UserMenu className="rounded-full">
      <Avatar name={user.name || user.email} />
    </UserMenu>
  );
}

export function HeaderUserSkeleton() {
  return (
    <div aria-busy="true" className="p-1">
      <Skeleton className="size-8 rounded-full" />
    </div>
  );
}
