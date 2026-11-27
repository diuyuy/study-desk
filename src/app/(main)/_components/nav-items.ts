import {
  BookA,
  Layers2,
  NotebookPen,
  SquareKanban,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: "/words" | "/notes" | "/review" | "/todos";
  label: string;
  icon: LucideIcon;
};

/** 사이드바와 하단 탭바가 공유하는 주요 메뉴 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/notes", label: "노트", icon: NotebookPen },
  { href: "/words", label: "단어", icon: BookA },
  { href: "/review", label: "복습", icon: Layers2 },
  { href: "/todos", label: "할 일", icon: SquareKanban },
];

/** 하위 경로(/notes/abc 등)에 있어도 해당 메뉴를 활성으로 본다 */
export function isNavActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
