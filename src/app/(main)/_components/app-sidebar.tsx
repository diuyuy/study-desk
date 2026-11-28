import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { SidebarNav } from "./sidebar-nav";
import { SidebarToggle } from "./sidebar-toggle";
import { SidebarUser, SidebarUserSkeleton } from "./user-section";

/**
 * 데스크톱(md 이상) 전용 사이드바.
 * 너비와 라벨 표시는 <html data-sidebar="collapsed"> 를 보는 sidebar-collapsed: variant 가 처리한다.
 */
export function AppSidebar() {
  return (
    <aside
      id="app-sidebar"
      className="hidden w-60 shrink-0 flex-col overflow-hidden border-r border-border bg-surface transition-[width] duration-200 ease-paper sidebar-collapsed:w-16 md:flex"
    >
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 px-3 sidebar-collapsed:justify-center">
        <Link
          href="/words"
          className="flex min-w-0 items-center gap-2 rounded-control sidebar-collapsed:hidden"
        >
          <Image
            src="/app-icon.png"
            alt=""
            width={28}
            height={28}
            className="shrink-0 rounded-control"
          />
          <span className="truncate font-display text-lead font-semibold tracking-tight">
            Study Desk
          </span>
        </Link>
        <SidebarToggle />
      </div>

      <Suspense fallback={<div aria-hidden className="flex-1" />}>
        <SidebarNav />
      </Suspense>

      <div className="shrink-0 border-t border-border p-3">
        <Suspense fallback={<SidebarUserSkeleton />}>
          <SidebarUser />
        </Suspense>
      </div>
    </aside>
  );
}
