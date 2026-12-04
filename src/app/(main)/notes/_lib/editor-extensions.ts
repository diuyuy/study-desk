import { Extension, type NodeViewRenderer } from "@tiptap/react";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { BlockMath, InlineMath } from "@tiptap/extension-mathematics";
import { TableKit } from "@tiptap/extension-table";
import { Markdown } from "@tiptap/markdown";
import { Plugin } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { common, createLowlight } from "lowlight";
import { MarkdownPaste } from "./markdown-paste";

// 자주 쓰는 언어(~35개)만 등록한다. 색은 globals.css 의 --code-* 토큰이 정한다.
const lowlight = createLowlight(common);

export type MathClickHandler = (
  kind: "inline" | "block",
  latex: string,
  pos: number,
) => void;

const IS_MAC =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/** 수식 단축키를 눌렀을 때 호출된다. 처리했으면 true 를 돌려준다. */
export type MathShortcutHandler = (kind: "inline" | "block") => boolean;

/**
 * 노트 에디터가 쓰는 확장 목록.
 * 나중에 서버에서 content 를 검증하거나 HTML/Markdown 으로 변환할 때도 같은 목록을 써야 한다.
 */
export function createNoteExtensions({
  onMathClick,
  onMathShortcut,
  codeBlockView,
}: {
  onMathClick?: MathClickHandler;
  onMathShortcut?: MathShortcutHandler;
  /** 코드 블록 노드 뷰(복사 버튼). 화면 없이 쓸 때는 넘기지 않는다. */
  codeBlockView?: NodeViewRenderer;
} = {}) {
  return [
    StarterKit.configure({
      heading: { levels: [2, 3, 4] },
      link: { openOnClick: false, autolink: true },
      // 문법 하이라이트가 되는 CodeBlockLowlight 로 대체한다(노드 이름은 같은 codeBlock).
      codeBlock: false,
    }),
    CodeBlockLowlight.extend({
      addNodeView: codeBlockView ? () => codeBlockView : undefined,
    }).configure({ lowlight }),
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
    // 수식 단축키. Mod-e 는 StarterKit 의 인라인 코드 단축키라 쓰지 않는다.
    Extension.create({
      name: "mathShortcuts",
      addKeyboardShortcuts() {
        return {
          "Mod-Shift-e": () => onMathShortcut?.("inline") ?? false,
        };
      },
      addProseMirrorPlugins() {
        return [
          new Plugin({
            props: {
              // Mod-Alt-e 는 키맵으로 등록하지 않는다. macOS 에서 ⌥E 는 데드 키라
              // event.key 가 "Dead" 로 와서 ProseMirror 키맵이 매칭하지 못하므로
              // 물리 키(event.code)로 직접 판단한다.
              handleKeyDown: (_view, event) => {
                const mod = IS_MAC ? event.metaKey : event.ctrlKey;
                if (
                  event.code !== "KeyE" ||
                  !mod ||
                  !event.altKey ||
                  event.shiftKey ||
                  (IS_MAC ? event.ctrlKey : event.metaKey)
                ) {
                  return false;
                }
                if (!onMathShortcut?.("block")) return false;
                event.preventDefault();
                return true;
              },
            },
          }),
        ];
      },
    }),
    Markdown,
    MarkdownPaste,
  ];
}
