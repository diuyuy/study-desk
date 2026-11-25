/**
 * 몰입형 화면(플래시카드 복습 등)용 레이아웃.
 * 사이드바/탭바 없이 화면 전체를 쓰고, 나가기 버튼 등 헤더는 각 페이지가 직접 구성한다.
 */
export default function FocusLayout({ children }: LayoutProps<"/">) {
  return <div className="flex h-dvh flex-col bg-background">{children}</div>;
}
