import { BookA, NotebookPen, SquareKanban, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: "/words" | "/folders" | "/todos";
  label: string;
  icon: LucideIcon;
};

/** 사이드바와 하단 탭바가 공유하는 주요 메뉴 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/words", label: "단어", icon: BookA },
  { href: "/folders", label: "노트", icon: NotebookPen },
  { href: "/todos", label: "할 일", icon: SquareKanban },
];

/** 하위 경로(/folders/abc 등)에 있어도 해당 메뉴를 활성으로 본다 */
export function isNavActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
