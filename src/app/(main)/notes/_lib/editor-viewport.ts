import { Selection } from "@tiptap/pm/state";
import type { Editor, FocusPosition } from "@tiptap/react";

/**
 * 노트 본문이 스크롤되는 컨테이너와, 고정 바들에 가려지지 않는 영역의 위쪽 경계(뷰포트 y).
 * 고정 바(상단 바, 편집 툴바)는 data-sticky-chrome 으로 표시한다.
 * 아직 붙지 않은 바도 있을 수 있으니 실제 위치 대신
 * "붙었을 때의 아래쪽 = CSS top + 높이" 로 계산한다.
 */
export function editorViewport(editor: Editor) {
  const scroller = editor.view.dom.closest("section");
  if (!scroller) return null;

  let covered = 0;
  for (const bar of scroller.querySelectorAll<HTMLElement>(
    "[data-sticky-chrome]",
  )) {
    const top = parseFloat(getComputedStyle(bar).top) || 0;
    covered = Math.max(covered, top + bar.offsetHeight);
  }
  return {
    scroller,
    visibleTop: scroller.getBoundingClientRect().top + covered,
  };
}

/**
 * 보던 위치의 기준점. 보이는 영역 맨 위에 걸친 최상위 블록의 순서와,
 * 그 블록이 보이는 영역 위쪽 경계에서 떨어진 거리다.
 * 모드 전환 중에 문서는 바뀌지 않으므로 DOM 요소 대신 순서로 가리킨다.
 */
export type ViewportAnchor = { index: number; offset: number };

/** 편집 툴바가 생기거나 사라지기 전에 지금 보던 위치를 기록한다. */
export function captureViewportAnchor(editor: Editor): ViewportAnchor | null {
  const viewport = editorViewport(editor);
  if (!viewport) return null;

  const root = editor.view.dom;
  // 본문 시작이 보이면 제목 쪽을 보고 있는 것이므로 자연스럽게 밀리도록 둔다.
  if (root.getBoundingClientRect().top >= viewport.visibleTop) return null;

  const blocks = root.children;
  if (blocks.length === 0) return null;
  let index = 0;
  while (
    index < blocks.length - 1 &&
    blocks[index].getBoundingClientRect().bottom <= viewport.visibleTop
  ) {
    index++;
  }
  return {
    index,
    offset: blocks[index].getBoundingClientRect().top - viewport.visibleTop,
  };
}

/** 기록한 블록이 다시 보이는 영역 위쪽 경계에서 같은 거리에 오도록 스크롤한다. */
export function restoreViewportAnchor(editor: Editor, anchor: ViewportAnchor) {
  const viewport = editorViewport(editor);
  const block = editor.view.dom.children[anchor.index];
  if (!viewport || !block) return;

  const offset = block.getBoundingClientRect().top - viewport.visibleTop;
  viewport.scroller.scrollTop += offset - anchor.offset;
}

/** 커서를 둘 줄과 보이는 영역 위쪽 경계 사이 여백(px) */
const CARET_GAP = 8;
/** 맨 위 줄이 고정 바에 가려 있으면 다음 줄을 찾는 최대 횟수 */
const MAX_LINE_TRIES = 3;

/** 보이는 영역 맨 위 줄의 시작 위치. 편집 모드로 들어갈 때 커서를 여기에 둔다. */
export function firstVisiblePosition(editor: Editor): FocusPosition {
  const viewport = editorViewport(editor);
  if (!viewport) return "start";

  const { view, state } = editor;
  const rect = view.dom.getBoundingClientRect();
  if (rect.top >= viewport.visibleTop) return "start";

  let fallback: number | null = null;
  let top = viewport.visibleTop + CARET_GAP;
  for (let i = 0; i < MAX_LINE_TRIES && top < rect.bottom; i++) {
    const hit = view.posAtCoords({ left: rect.left + 1, top });
    if (!hit) break;
    const $pos = state.doc.resolve(hit.pos);
    const selection =
      Selection.findFrom($pos, 1, true) ?? Selection.findFrom($pos, -1, true);
    if (!selection) break;

    const caret = view.coordsAtPos(selection.head);
    if (caret.top >= viewport.visibleTop) return selection.head;
    // 줄 윗부분이 고정 바에 가려 있으면 다음 줄을 본다.
    fallback ??= selection.head;
    top = caret.bottom + 1;
  }
  return fallback ?? "end";
}
