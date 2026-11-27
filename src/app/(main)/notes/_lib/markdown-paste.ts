import { Extension } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";

/**
 * 붙여넣은 일반 텍스트에 Markdown 문법이 보이면 Markdown으로 파싱해서 넣는다.
 * - text/html 이 함께 오면(웹페이지·워드 복사 등) 기본 붙여넣기에 맡긴다.
 * - 코드 블록 안에서는 원문 그대로 붙여넣는다.
 */
const MARKDOWN_SIGNS = [
  /^#{1,6}\s/m, // 제목
  /^\s*[-*+]\s/m, // 글머리 목록
  /^\s*\d+[.)]\s/m, // 번호 목록
  /^>\s?/m, // 인용
  /^```/m, // 코드 블록
  /^\$\$/m, // 블록 수식
  /\*\*[^*\n]+\*\*/, // 굵게
  /~~[^~\n]+~~/, // 취소선
  /`[^`\n]+`/, // 인라인 코드
  /\[[^\]\n]+\]\([^)\s]+\)/, // 링크
  /\$[^$\n]+\$/, // 인라인 수식
  /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/m, // 표 구분선 (|---|---|)
];

export function looksLikeMarkdown(value: string) {
  return MARKDOWN_SIGNS.some((sign) => sign.test(value));
}

export const MarkdownPaste = Extension.create({
  name: "markdownPaste",

  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey("markdownPaste"),
        props: {
          handlePaste(_view, event) {
            const data = event.clipboardData;
            if (!data || data.types.includes("text/html")) return false;
            if (editor.isActive("codeBlock")) return false;

            const value = data.getData("text/plain");
            if (!value || !looksLikeMarkdown(value)) return false;

            return editor.commands.insertContent(value, {
              contentType: "markdown",
            });
          },
        },
      }),
    ];
  },
});
