import { BlockMath, InlineMath } from "@tiptap/extension-mathematics";
import { TableKit } from "@tiptap/extension-table";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { MarkdownPaste } from "./markdown-paste";

export type MathClickHandler = (
  kind: "inline" | "block",
  latex: string,
  pos: number,
) => void;

/**
 * 노트 에디터가 쓰는 확장 목록.
 * 나중에 서버에서 content 를 검증하거나 HTML/Markdown 으로 변환할 때도 같은 목록을 써야 한다.
 */
export function createNoteExtensions(onMathClick?: MathClickHandler) {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      link: { openOnClick: false, autolink: true },
    }),
    // 표: 열 너비 드래그 조절(편집 모드에서만 동작)과 셀 병합을 지원한다.
    TableKit.configure({
      table: { resizable: true, cellMinWidth: 64 },
    }),
    // Mathematics 확장은 인라인·블록에 같은 katexOptions 를 넘겨서
    // 블록 수식도 인라인 모양(lim 아래첨자, 작은 분수)으로 렌더된다.
    // 그래서 둘을 따로 등록하고 블록 수식에만 displayMode 를 켠다.
    BlockMath.configure({
      katexOptions: { throwOnError: false, displayMode: true },
      onClick: (node, pos) => onMathClick?.("block", node.attrs.latex, pos),
    }),
    InlineMath.configure({
      katexOptions: { throwOnError: false },
      onClick: (node, pos) => onMathClick?.("inline", node.attrs.latex, pos),
    }),
    Markdown,
    MarkdownPaste,
  ];
}
