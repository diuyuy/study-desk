import { useEditorState, type Editor } from "@tiptap/react";

export type TocItem = { level: number; text: string; pos: number };

/**
 * 문서의 헤딩 목록을 구독한다.
 * 헤딩에 id 를 붙이지 않고 문서 위치(pos)로 가리키므로 저장되는 본문 형식은 그대로다.
 */
export function useHeadings(editor: Editor | null): TocItem[] {
  return (
    useEditorState({
      editor,
      // 스냅샷의 editor 는 첫 transaction 전까지 처음 받은 값(null)으로 남으므로
      // 인자로 받은 editor 를 쓴다. 인라인 selector 라 렌더마다 다시 계산된다.
      selector: () => {
        if (!editor) return [];
        const items: TocItem[] = [];
        editor.state.doc.descendants((node, pos) => {
          if (node.type.name !== "heading") return true;
          items.push({ level: node.attrs.level, text: node.textContent, pos });
          // 헤딩 안쪽은 더 볼 필요 없다.
          return false;
        });
        return items;
      },
    }) ?? []
  );
}

/** 헤딩과 가려지는 고정 바 사이에 남길 여백(px) */
const HEADING_GAP = 16;

function headingElement(editor: Editor, pos: number) {
  const dom = editor.view.nodeDOM(pos);
  return dom instanceof HTMLElement ? dom : null;
}

/**
 * 노트 본문이 스크롤되는 컨테이너와, 그 위쪽을 덮는 고정 바들의 높이.
 * 고정 바(상단 바, 편집 툴바)는 data-sticky-chrome 으로 표시한다.
 * 아직 붙지 않은 바도 있을 수 있으니 실제 위치 대신
 * "붙었을 때의 아래쪽 = CSS top + 높이" 로 계산한다.
 */
function scrollContext(editor: Editor) {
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
    containerTop: scroller.getBoundingClientRect().top,
    offset: covered + HEADING_GAP,
  };
}

/** 헤딩이 고정 바 바로 아래에 오도록 스크롤한다. */
export function scrollToHeading(editor: Editor, pos: number) {
  const element = headingElement(editor, pos);
  const context = scrollContext(editor);
  if (!element || !context) return;

  const { scroller, containerTop, offset } = context;
  const top = element.getBoundingClientRect().top - containerTop;
  scroller.scrollTo({
    top: scroller.scrollTop + top - offset,
    behavior: "instant",
  });
}

/**
 * 지금 읽고 있는 헤딩의 pos.
 * 위쪽이 고정 바 아래 선을 넘어 올라간 마지막 헤딩이다.
 */
export function findCurrentHeading(editor: Editor, headings: TocItem[]) {
  const context = scrollContext(editor);
  if (!context) return null;

  const { containerTop, offset } = context;
  let current: number | null = null;
  for (const { pos } of headings) {
    const element = headingElement(editor, pos);
    if (!element) continue;
    // 스크롤 직후 소수점 오차를 감안해 1px 여유를 둔다.
    if (element.getBoundingClientRect().top - containerTop - offset > 1) break;
    current = pos;
  }
  return current;
}
