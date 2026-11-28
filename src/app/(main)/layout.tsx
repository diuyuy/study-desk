import { Suspense } from "react";
import { AppSidebar } from "./_components/app-sidebar";
import { BottomTabBar } from "./_components/bottom-tab-bar";
import { MobileHeader } from "./_components/mobile-header";

/**
 * 앱 셸: 화면 높이를 고정하고 <main> 만 스크롤한다.
 * - md 이상: [사이드바 | 본문]
 * - md 미만: [헤더 / 본문 / 하단 탭바]
 * 칸반, 에디터처럼 높이를 채워야 하는 화면은 h-full 로 본문 영역을 그대로 쓸 수 있다.
 */
export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-small focus:shadow-lifted"
      >
        본문으로 건너뛰기
      </a>

      <AppSidebar />
      <MobileHeader />

      <main
        id="main-content"
        className="min-h-0 min-w-0 flex-1 overflow-y-auto"
      >
        {children}
      </main>

      <Suspense
        fallback={
          <div
            aria-hidden
            className="h-[calc(3.5rem+1px+env(safe-area-inset-bottom))] shrink-0 border-t border-border bg-surface md:hidden"
          />
        }
      >
        <BottomTabBar />
      </Suspense>
    </div>
  );
}
