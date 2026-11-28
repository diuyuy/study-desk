import { type MouseEvent, useRef, useState } from "react";

/** 우클릭 메뉴를 띄울 화면 좌표를 관리한다. 메뉴가 닫히면 포커스를 항목 버튼으로 되돌린다. */
export function useContextMenu() {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  /** null 이면 닫힘 */
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);

  function openMenu(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    // Shift+F10·메뉴 키처럼 키보드로 연 경우에는 좌표가 없으므로 항목 버튼 아래에 띄운다.
    if (event.clientX === 0 && event.clientY === 0) {
      const rect = event.currentTarget.getBoundingClientRect();
      setMenuAt({ x: rect.left + 8, y: rect.bottom });
    } else {
      setMenuAt({ x: event.clientX, y: event.clientY });
    }
  }

  function handleOpenChange(next: boolean) {
    if (next) return;
    setMenuAt(null);
    // 메뉴의 기준점은 포커스를 받을 수 없으므로, 포커스가 갈 곳을 잃었으면 항목 버튼으로 되돌린다.
    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (!active || active === document.body) buttonRef.current?.focus();
    });
  }

  /** 이름 변경을 취소했을 때 등, 다시 그려진 항목 버튼으로 포커스를 옮긴다. */
  function focusButton() {
    requestAnimationFrame(() => buttonRef.current?.focus());
  }

  return { buttonRef, menuAt, openMenu, handleOpenChange, focusButton };
}
