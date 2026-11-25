import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { HeaderUser, HeaderUserSkeleton } from "./user-section";

/** 모바일(md 미만) 전용 상단 바 */
export function MobileHeader() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-4 md:hidden">
      <Link href="/words" className="flex items-center gap-2 rounded-control">
        <Image
          src="/app-icon.png"
          alt=""
          width={28}
          height={28}
          className="rounded-control"
        />
        <span className="font-display text-lead font-semibold tracking-tight">
          Study Desk
        </span>
      </Link>
      <Suspense fallback={<HeaderUserSkeleton />}>
        <HeaderUser />
      </Suspense>
    </header>
  );
}
