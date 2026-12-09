"use client";

import "katex/dist/katex.min.css";
import {
  EditorContent,
  ReactNodeViewRenderer,
  useEditor,
  type Editor,
  type JSONContent,
} from "@tiptap/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createNoteExtensions } from "../../_lib/editor-extensions";
import { firstVisiblePosition } from "../../_lib/editor-viewport";
import { CodeBlockView } from "./code-block-view";
import {
  CodeBlockBubbleMenu,
  EditorBubbleMenu,
  EditorToolbar,
  TableBubbleMenu,
  type MathKind,
} from "./editor-toolbar";
import { MathDialog, type MathTarget } from "./math-dialog";

/**
 * Tiptap 에디터 본체.
 * Tiptap 은 렌더 중에 Math.random() 을 호출하므로(cacheComponents 프리렌더 에러)
 * 이 컴포넌트는 반드시 next/dynamic 의 ssr: false 로 불러와 클라이언트에서만 렌더한다.
 */
export function NoteEditor({
  content,
  editing,
  onChange,
  onReady,
}: {
  content: JSONContent;
  editing: boolean;
  /** 본문이 바뀌었음을 알린다. JSON 변환은 저장 시점에 부모가 editor.getJSON() 으로 한다. */
  onChange: () => void;
  onReady: (editor: Editor | null) => void;
}) {
  const [math, setMath] = useState<MathTarget | null>(null);
  // 확장의 클릭 핸들러는 생성 시점에 고정되므로 편집 여부는 ref 로 읽는다.
  const editingRef = useRef(editing);
  const onChangeRef = useRef(onChange);
  const requestMathRef = useRef<(kind: MathKind) => void>(() => {});

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  const editor = useEditor({
    immediatelyRender: true,
    // 툴바는 useEditorState 로 필요한 값만 구독한다.
    shouldRerenderOnTransaction: false,
    editable: editing,
    extensions: createNoteExtensions({
      codeBlockView: ReactNodeViewRenderer(CodeBlockView),
      onMathClick: (kind, latex, pos) => {
        if (editingRef.current) setMath({ kind, latex, pos });
      },
      // 툴바의 수식 버튼과 같은 동작(Mod-Shift-e: 인라인, Mod-Alt-e: 블록).
      onMathShortcut: (kind) => {
        if (!editingRef.current) return false;
        requestMathRef.current(kind);
        return true;
      },
    }),
    content,
    editorProps: {
      attributes: { class: "note-content", "aria-label": "노트 본문" },
    },
    onUpdate: () => onChangeRef.current(),
  });

  useEffect(() => {
    onReady(editor);
  }, [editor, onReady]);

  // 부모가 레이아웃 단계에서 스크롤을 되돌리기 전에 편집 가능 여부부터 반영한다.
  // (자식의 layout effect 가 부모보다 먼저 실행된다.)
  const focusOnEnterRef = useRef(false);
  useLayoutEffect(() => {
    if (!editor || editor.isEditable === editing) return;
    editingRef.current = editing;
    // emitUpdate=false: 모드 전환만으로 저장이 일어나지 않게 한다.
    editor.setEditable(editing, false);
    focusOnEnterRef.current = editing;
  }, [editor, editing]);

  // 보던 위치로 스크롤이 돌아온 뒤, 화면 맨 위 줄에 커서를 둔다. 스크롤은 하지 않는다.
  useEffect(() => {
    if (!editor || !focusOnEnterRef.current) return;
    focusOnEnterRef.current = false;
    editor.commands.focus(firstVisiblePosition(editor), {
      scrollIntoView: false,
    });
  }, [editor, editing]);

  function requestMath(kind: MathKind) {
    if (!editor) return;
    const { from, to, empty } = editor.state.selection;
    const selected = empty ? "" : editor.state.doc.textBetween(from, to, " ");
    setMath({ kind, latex: selected });
  }

  // 단축키 핸들러는 에디터 생성 시점에 고정되므로 최신 requestMath 를 ref 로 넘긴다.
  useEffect(() => {
    requestMathRef.current = requestMath;
  });

  function applyMath(latex: string) {
    if (!editor || !math) return;
    const { kind, pos } = math;
    setMath(null);
    if (!latex) {
      if (pos !== undefined) removeMath();
      return;
    }

    const chain = editor.chain().focus();
    if (pos !== undefined) {
      if (kind === "inline") chain.updateInlineMath({ latex, pos });
      else chain.updateBlockMath({ latex, pos });
    } else {
      // 선택한 텍스트가 있으면 그 자리를 수식으로 바꾼다.
      chain.deleteSelection();
      if (kind === "inline") chain.insertInlineMath({ latex });
      else chain.insertBlockMath({ latex });
    }
    chain.run();
  }

  function removeMath() {
    if (!editor || !math || math.pos === undefined) return;
    const { kind, pos } = math;
    setMath(null);
    const chain = editor.chain().focus();
    if (kind === "inline") chain.deleteInlineMath({ pos });
    else chain.deleteBlockMath({ pos });
    chain.run();
  }

  return (
    <>
      {editing && editor && (
        <>
          <EditorToolbar editor={editor} onRequestMath={requestMath} />
          <EditorBubbleMenu editor={editor} onRequestMath={requestMath} />
          <TableBubbleMenu editor={editor} />
          <CodeBlockBubbleMenu editor={editor} />
        </>
      )}
      <EditorContent editor={editor} className="min-h-64 py-7" />
      <MathDialog
        target={math}
        onClose={() => setMath(null)}
        onSubmit={applyMath}
        onDelete={removeMath}
      />
    </>
  );
}
