"use client";

import { type RefObject, useEffect } from "react";

/**
 * 다중 선택은 Esc 로 해제한다.
 * 항목을 옮기면 버튼이 다른 폴더 아래에 새로 그려지며 포커스가 <body> 로 빠지므로,
 * 탐색기가 아니라 document 에서 받는다. 단 포커스가 탐색기 안이나 <body> 일 때만 처리해
 * 편집기·메뉴·확인 창의 Esc 는 건드리지 않는다. (이름 변경·검색 입력창이 먼저 처리한 Esc 도 건너뛴다)
 *
 * clear 는 매 렌더 다시 등록하지 않도록 고정된 함수를 넘겨야 한다.
 */
export function useSelectionEscape(
  containerRef: RefObject<HTMLElement | null>,
  hasSelection: boolean,
  clear: () => void,
) {
  useEffect(() => {
    if (!hasSelection) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        event.isComposing
      ) {
        return;
      }
      const { target } = event;
      const inExplorer =
        target instanceof Node && !!containerRef.current?.contains(target);
      if (target !== document.body && !inExplorer) return;
      event.preventDefault();
      clear();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [containerRef, hasSelection, clear]);
}
