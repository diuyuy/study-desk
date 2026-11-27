/* Select / Combobox 가 함께 쓰는 listbox 팝오버 유틸 */

const VIEWPORT_GAP = 8;
const ANCHOR_GAP = 4;
const MAX_HEIGHT = 320;

/** 목록 안의 선택 가능한 옵션들 (DOM 순서) */
export function getOptions(content: HTMLElement | null) {
  if (!content) return [];
  return Array.from(
    content.querySelectorAll<HTMLElement>(
      '[role="option"]:not([aria-disabled="true"])',
    ),
  );
}

/** anchor 기준으로 팝오버 위치를 잡는다. 아래 공간이 부족하면 위로 뒤집는다. */
export function positionPopover(anchor: HTMLElement, content: HTMLElement) {
  const rect = anchor.getBoundingClientRect();
  content.style.minWidth = `${rect.width}px`;
  content.style.maxHeight = "";
  const naturalHeight = Math.min(content.scrollHeight, MAX_HEIGHT);

  const below = window.innerHeight - rect.bottom - ANCHOR_GAP - VIEWPORT_GAP;
  const above = rect.top - ANCHOR_GAP - VIEWPORT_GAP;
  const placeBelow = below >= naturalHeight || below >= above;
  const maxHeight = Math.min(MAX_HEIGHT, placeBelow ? below : above);
  const height = Math.min(naturalHeight, maxHeight);

  const width = content.offsetWidth;
  const left = Math.min(
    Math.max(rect.left, VIEWPORT_GAP),
    window.innerWidth - width - VIEWPORT_GAP,
  );

  content.style.maxHeight = `${maxHeight}px`;
  content.style.left = `${Math.max(left, VIEWPORT_GAP)}px`;
  content.style.top = `${placeBelow ? rect.bottom + ANCHOR_GAP : rect.top - ANCHOR_GAP - height}px`;
  content.dataset.side = placeBelow ? "bottom" : "top";
}
