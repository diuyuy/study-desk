"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Sigma,
  SquareCode,
  SquareSigma,
  Strikethrough,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";

export type MathKind = "inline" | "block";

function ToolButton({
  icon: Icon,
  label,
  active,
  disabled,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      // 버튼이 에디터의 선택 영역을 빼앗지 않도록 한다.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-control text-foreground-muted transition-colors",
        "hover:bg-surface-sunken hover:text-foreground disabled:pointer-events-none disabled:opacity-40",
        active && "bg-interactive-wash text-interactive hover:bg-interactive-wash hover:text-interactive",
      )}
    >
      <Icon aria-hidden className="size-4" />
    </button>
  );
}

function Divider() {
  return <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />;
}

function useMarkState(editor: Editor) {
  return useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      strike: editor.isActive("strike"),
      code: editor.isActive("code"),
    }),
  });
}

export function EditorToolbar({
  editor,
  onRequestMath,
}: {
  editor: Editor;
  onRequestMath: (kind: MathKind) => void;
}) {
  const marks = useMarkState(editor);
  const blocks = useEditorState({
    editor,
    selector: ({ editor }) => ({
      h2: editor.isActive("heading", { level: 2 }),
      h3: editor.isActive("heading", { level: 3 }),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      blockquote: editor.isActive("blockquote"),
      codeBlock: editor.isActive("codeBlock"),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });

  const run = () => editor.chain().focus();

  return (
    <div
      role="toolbar"
      aria-label="서식"
      data-sticky-chrome
      className="sticky top-14 z-10 -mx-2 flex items-center gap-0.5 overflow-x-auto border-b border-border bg-surface/95 px-2 py-2 backdrop-blur"
    >
      <ToolButton icon={Undo2} label="실행 취소" disabled={!blocks.canUndo} onClick={() => run().undo().run()} />
      <ToolButton icon={Redo2} label="다시 실행" disabled={!blocks.canRedo} onClick={() => run().redo().run()} />
      <Divider />
      <ToolButton icon={Heading2} label="제목 2" active={blocks.h2} onClick={() => run().toggleHeading({ level: 2 }).run()} />
      <ToolButton icon={Heading3} label="제목 3" active={blocks.h3} onClick={() => run().toggleHeading({ level: 3 }).run()} />
      <Divider />
      <ToolButton icon={Bold} label="굵게" active={marks.bold} onClick={() => run().toggleBold().run()} />
      <ToolButton icon={Italic} label="기울임" active={marks.italic} onClick={() => run().toggleItalic().run()} />
      <ToolButton icon={Strikethrough} label="취소선" active={marks.strike} onClick={() => run().toggleStrike().run()} />
      <ToolButton icon={Code} label="인라인 코드" active={marks.code} onClick={() => run().toggleCode().run()} />
      <Divider />
      <ToolButton icon={List} label="글머리 목록" active={blocks.bulletList} onClick={() => run().toggleBulletList().run()} />
      <ToolButton icon={ListOrdered} label="번호 목록" active={blocks.orderedList} onClick={() => run().toggleOrderedList().run()} />
      <ToolButton icon={Quote} label="인용" active={blocks.blockquote} onClick={() => run().toggleBlockquote().run()} />
      <ToolButton icon={SquareCode} label="코드 블록" active={blocks.codeBlock} onClick={() => run().toggleCodeBlock().run()} />
      <Divider />
      <ToolButton icon={Sigma} label="인라인 수식" onClick={() => onRequestMath("inline")} />
      <ToolButton icon={SquareSigma} label="블록 수식" onClick={() => onRequestMath("block")} />
    </div>
  );
}

/** 텍스트를 선택했을 때 뜨는 작은 서식 메뉴 */
export function EditorBubbleMenu({
  editor,
  onRequestMath,
}: {
  editor: Editor;
  onRequestMath: (kind: MathKind) => void;
}) {
  const marks = useMarkState(editor);
  const run = () => editor.chain().focus();

  return (
    <BubbleMenu
      editor={editor}
      className="flex items-center gap-0.5 rounded-control border border-border bg-surface p-1 shadow-floating"
    >
      <ToolButton icon={Bold} label="굵게" active={marks.bold} onClick={() => run().toggleBold().run()} />
      <ToolButton icon={Italic} label="기울임" active={marks.italic} onClick={() => run().toggleItalic().run()} />
      <ToolButton icon={Strikethrough} label="취소선" active={marks.strike} onClick={() => run().toggleStrike().run()} />
      <ToolButton icon={Code} label="인라인 코드" active={marks.code} onClick={() => run().toggleCode().run()} />
      <Divider />
      <ToolButton icon={Sigma} label="선택한 텍스트를 수식으로" onClick={() => onRequestMath("inline")} />
    </BubbleMenu>
  );
}
