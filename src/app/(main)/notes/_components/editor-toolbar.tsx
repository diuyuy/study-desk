"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  Tooltip,
  type TooltipSide,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { TextSelection } from "@tiptap/pm/state";
import { useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  BetweenHorizontalEnd,
  BetweenHorizontalStart,
  BetweenVerticalEnd,
  BetweenVerticalStart,
  Bold,
  Code,
  Columns3,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  PanelTop,
  Quote,
  Redo2,
  Rows3,
  Sigma,
  SquareCode,
  SquareSigma,
  Strikethrough,
  Table,
  TableCellsMerge,
  TableCellsSplit,
  Trash2,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { createContext, use } from "react";
import { CODE_LANGUAGES, PLAIN_TEXT } from "../_lib/code-languages";

export type MathKind = "inline" | "block";

/**
 * 툴팁이 뜨는 방향. 상단 툴바는 아래로(기본값),
 * 버블 메뉴는 선택한 텍스트를 가리지 않게 위로 띄운다.
 */
const TooltipSideContext = createContext<TooltipSide>("bottom");

/** 단축키 표기. 키는 Tiptap 과 같은 이름(Mod, Shift, Alt)으로 받는다. */
type Shortcut = readonly string[];

/** 수식 단축키. editor-extensions.ts 의 mathShortcuts 와 맞춰야 한다. */
const MATH_SHORTCUTS = {
  inline: ["Mod", "Shift", "E"],
  block: ["Mod", "Alt", "E"],
} as const satisfies Record<MathKind, Shortcut>;

// NoteEditor 는 ssr: false 로만 렌더되므로 navigator 를 바로 읽어도 된다.
const IS_MAC =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

const MAC_KEYS: Record<string, string> = { Mod: "⌘", Shift: "⇧", Alt: "⌥" };

function formatShortcut(keys: Shortcut) {
  return IS_MAC
    ? keys.map((key) => MAC_KEYS[key] ?? key).join("")
    : keys.map((key) => (key === "Mod" ? "Ctrl" : key)).join("+");
}

/** aria-keyshortcuts 값 (예: "Meta+Shift+E") */
function ariaShortcut(keys: Shortcut) {
  return keys
    .map((key) => (key === "Mod" ? (IS_MAC ? "Meta" : "Control") : key))
    .join("+");
}

function ToolButton({
  icon: Icon,
  label,
  shortcut,
  active,
  disabled,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  shortcut?: Shortcut;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const side = use(TooltipSideContext);

  return (
    <Tooltip
      content={
        shortcut ? (
          <span className="flex items-center gap-2">
            {label}
            <kbd className="font-sans opacity-60">
              {formatShortcut(shortcut)}
            </kbd>
          </span>
        ) : (
          label
        )
      }
      side={side}
    >
      <button
        type="button"
        aria-label={label}
        aria-keyshortcuts={shortcut ? ariaShortcut(shortcut) : undefined}
        aria-pressed={active}
        disabled={disabled}
        // 버튼이 에디터의 선택 영역을 빼앗지 않도록 한다.
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClick}
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-control text-foreground-muted transition-colors",
          "hover:bg-surface-sunken hover:text-foreground disabled:pointer-events-none disabled:opacity-40",
          active &&
            "bg-interactive-wash text-interactive hover:bg-interactive-wash hover:text-interactive",
        )}
      >
        <Icon aria-hidden className="size-4" />
      </button>
    </Tooltip>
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

/** 버블 메뉴 공통 스타일. 고정 툴바(z-10)보다 위에 떠야 툴바 아래로 가려지지 않는다. */
const BUBBLE_MENU_CLASS =
  "z-20 flex items-center gap-0.5 rounded-control border border-border bg-surface p-1 shadow-floating";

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
      canInsertTable: editor.can().insertTable(),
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
      <ToolButton
        icon={Undo2}
        label="실행 취소"
        disabled={!blocks.canUndo}
        onClick={() => run().undo().run()}
      />
      <ToolButton
        icon={Redo2}
        label="다시 실행"
        disabled={!blocks.canRedo}
        onClick={() => run().redo().run()}
      />
      <Divider />
      <ToolButton
        icon={Heading2}
        label="제목 2"
        active={blocks.h2}
        onClick={() => run().toggleHeading({ level: 2 }).run()}
      />
      <ToolButton
        icon={Heading3}
        label="제목 3"
        active={blocks.h3}
        onClick={() => run().toggleHeading({ level: 3 }).run()}
      />
      <Divider />
      <ToolButton
        icon={Bold}
        label="굵게"
        active={marks.bold}
        onClick={() => run().toggleBold().run()}
      />
      <ToolButton
        icon={Italic}
        label="기울임"
        active={marks.italic}
        onClick={() => run().toggleItalic().run()}
      />
      <ToolButton
        icon={Strikethrough}
        label="취소선"
        active={marks.strike}
        onClick={() => run().toggleStrike().run()}
      />
      <ToolButton
        icon={Code}
        label="인라인 코드"
        active={marks.code}
        onClick={() => run().toggleCode().run()}
      />
      <Divider />
      <ToolButton
        icon={List}
        label="글머리 목록"
        active={blocks.bulletList}
        onClick={() => run().toggleBulletList().run()}
      />
      <ToolButton
        icon={ListOrdered}
        label="번호 목록"
        active={blocks.orderedList}
        onClick={() => run().toggleOrderedList().run()}
      />
      <ToolButton
        icon={Quote}
        label="인용"
        active={blocks.blockquote}
        onClick={() => run().toggleBlockquote().run()}
      />
      <ToolButton
        icon={SquareCode}
        label="코드 블록"
        active={blocks.codeBlock}
        onClick={() => run().toggleCodeBlock().run()}
      />
      <Divider />
      <ToolButton
        icon={Sigma}
        label="인라인 수식"
        shortcut={MATH_SHORTCUTS.inline}
        onClick={() => onRequestMath("inline")}
      />
      <ToolButton
        icon={SquareSigma}
        label="블록 수식"
        shortcut={MATH_SHORTCUTS.block}
        onClick={() => onRequestMath("block")}
      />
      <Divider />
      <ToolButton
        icon={Table}
        label="표 삽입"
        disabled={!blocks.canInsertTable}
        onClick={() =>
          run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
        }
      />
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
      // 텍스트를 선택했을 때만 띄운다. 여러 셀 선택(CellSelection)이나
      // 수식 노드 선택일 때는 띄우지 않아 표 메뉴·수식 편집과 겹치지 않게 한다.
      shouldShow={({ editor, view, state }) =>
        editor.isEditable &&
        view.hasFocus() &&
        state.selection instanceof TextSelection &&
        !state.selection.empty
      }
      className={BUBBLE_MENU_CLASS}
    >
      <TooltipSideContext value="top">
        <ToolButton
          icon={Bold}
          label="굵게"
          active={marks.bold}
          onClick={() => run().toggleBold().run()}
        />
        <ToolButton
          icon={Italic}
          label="기울임"
          active={marks.italic}
          onClick={() => run().toggleItalic().run()}
        />
        <ToolButton
          icon={Strikethrough}
          label="취소선"
          active={marks.strike}
          onClick={() => run().toggleStrike().run()}
        />
        <ToolButton
          icon={Code}
          label="인라인 코드"
          active={marks.code}
          onClick={() => run().toggleCode().run()}
        />
        <Divider />
        <ToolButton
          icon={Sigma}
          label="선택한 텍스트를 수식으로"
          shortcut={MATH_SHORTCUTS.inline}
          onClick={() => onRequestMath("inline")}
        />
      </TooltipSideContext>
    </BubbleMenu>
  );
}

/** 커서가 표 안에 있을 때 표 위쪽에 뜨는 행·열 편집 메뉴 */
export function TableBubbleMenu({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      canMerge: editor.can().mergeCells(),
      canSplit: editor.can().splitCell(),
      canDeleteRow: editor.can().deleteRow(),
      canDeleteColumn: editor.can().deleteColumn(),
    }),
  });
  const run = () => editor.chain().focus();

  return (
    <BubbleMenu
      editor={editor}
      pluginKey="tableBubbleMenu"
      // 텍스트를 드래그하는 동안은 서식 메뉴에 자리를 내준다.
      shouldShow={({ editor, state }) =>
        editor.isEditable &&
        editor.isActive("table") &&
        !(state.selection instanceof TextSelection && !state.selection.empty)
      }
      // 선택 영역이 아니라 표 자체에 붙여서 텍스트 메뉴와 겹치지 않게 한다.
      getReferencedVirtualElement={() => {
        const table = findSelectedTable(editor);
        return table
          ? { getBoundingClientRect: () => table.getBoundingClientRect() }
          : null;
      }}
      options={{ placement: "top-start", offset: 8 }}
      className={BUBBLE_MENU_CLASS}
    >
      <TooltipSideContext value="top">
        <ToolButton
          icon={BetweenHorizontalStart}
          label="위에 행 추가"
          onClick={() => run().addRowBefore().run()}
        />
        <ToolButton
          icon={BetweenHorizontalEnd}
          label="아래에 행 추가"
          onClick={() => run().addRowAfter().run()}
        />
        <ToolButton
          icon={Rows3}
          label="행 삭제"
          disabled={!state.canDeleteRow}
          onClick={() => run().deleteRow().run()}
        />
        <Divider />
        <ToolButton
          icon={BetweenVerticalStart}
          label="왼쪽에 열 추가"
          onClick={() => run().addColumnBefore().run()}
        />
        <ToolButton
          icon={BetweenVerticalEnd}
          label="오른쪽에 열 추가"
          onClick={() => run().addColumnAfter().run()}
        />
        <ToolButton
          icon={Columns3}
          label="열 삭제"
          disabled={!state.canDeleteColumn}
          onClick={() => run().deleteColumn().run()}
        />
        <Divider />
        <ToolButton
          icon={TableCellsMerge}
          label="셀 병합"
          disabled={!state.canMerge}
          onClick={() => run().mergeCells().run()}
        />
        <ToolButton
          icon={TableCellsSplit}
          label="셀 분할"
          disabled={!state.canSplit}
          onClick={() => run().splitCell().run()}
        />
        <ToolButton
          icon={PanelTop}
          label="머리글 행 전환"
          onClick={() => run().toggleHeaderRow().run()}
        />
        <Divider />
        <ToolButton
          icon={Trash2}
          label="표 삭제"
          onClick={() => run().deleteTable().run()}
        />
      </TooltipSideContext>
    </BubbleMenu>
  );
}

/** 코드 블록 테두리에서 언어 메뉴까지의 간격(px) */
const CODE_MENU_INSET = 8;
/** 코드 블록 오른쪽 위 복사 버튼(code-block-view.tsx, size-7)과 그 옆 간격 */
const CODE_COPY_BUTTON_SPACE = 28 + 4;

/** 커서가 코드 블록 안에 있을 때 코드 블록 안쪽 오른쪽 위에 뜨는 언어 선택 메뉴 */
export function CodeBlockBubbleMenu({ editor }: { editor: Editor }) {
  const language = useEditorState({
    editor,
    selector: ({ editor }) =>
      (editor.getAttributes("codeBlock").language as string | null) ?? null,
  });
  // 마크다운에서 들어온 별칭(ts, py 등)처럼 목록에 없는 값도 그대로 보여준다.
  const unlisted =
    language && !CODE_LANGUAGES.some((item) => item.value === language)
      ? language
      : null;

  function changeLanguage(value: string) {
    editor
      .chain()
      .focus()
      .updateAttributes("codeBlock", {
        language: value === PLAIN_TEXT ? null : value,
      })
      .run();
  }

  return (
    <BubbleMenu
      editor={editor}
      pluginKey="codeBlockBubbleMenu"
      // 텍스트를 드래그하는 동안은 서식 메뉴에 자리를 내준다.
      shouldShow={({ editor, state }) =>
        editor.isEditable &&
        editor.isActive("codeBlock") &&
        !(state.selection instanceof TextSelection && !state.selection.empty)
      }
      getReferencedVirtualElement={() => {
        const pre = findSelectedElement(editor, "pre");
        return pre
          ? { getBoundingClientRect: () => pre.getBoundingClientRect() }
          : null;
      }}
      // top-end 에서 메뉴 높이만큼 아래로 당겨 코드 블록 안쪽 오른쪽 위에 겹쳐 띄운다.
      // -end 정렬에서 alignmentAxis 의 양수는 안쪽(왼쪽)으로 민다.
      // 복사 버튼을 가리지 않도록 그 왼쪽에 띄운다.
      options={{
        placement: "top-end",
        offset: ({ rects }) => ({
          mainAxis: -rects.floating.height - CODE_MENU_INSET,
          alignmentAxis: CODE_MENU_INSET + CODE_COPY_BUTTON_SPACE,
        }),
      }}
      className={cn(BUBBLE_MENU_CLASS, "shadow-sheet")}
    >
      <Select value={language ?? PLAIN_TEXT} onValueChange={changeLanguage}>
        <SelectTrigger
          aria-label="코드 언어"
          className="h-7 w-40 border-transparent text-small hover:border-border"
          // 버블 메뉴는 에디터가 포커스를 잃으면 닫힌다. relatedTarget 이 메뉴 안이면
          // 유지되므로, 클릭으로 포커스를 주지 않는 Safari 에서도 트리거에 직접 포커스한다.
          onMouseDown={(event) => {
            event.preventDefault();
            event.currentTarget.focus();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") editor.commands.focus();
          }}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-72 w-40">
          <SelectItem value={PLAIN_TEXT}>일반 텍스트</SelectItem>
          {unlisted && <SelectItem value={unlisted}>{unlisted}</SelectItem>}
          <SelectSeparator />
          {CODE_LANGUAGES.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </BubbleMenu>
  );
}

function findSelectedTable(editor: Editor): HTMLElement | null {
  // resizable 표는 .tableWrapper 로 감싸져 있어서 보이는 너비 기준으로 위치를 잡는다.
  return findSelectedElement(editor, ".tableWrapper, table");
}

function findSelectedElement(
  editor: Editor,
  selector: string,
): HTMLElement | null {
  const { node } = editor.view.domAtPos(editor.state.selection.from);
  const element = node instanceof HTMLElement ? node : node.parentElement;
  return element?.closest<HTMLElement>(selector) ?? null;
}
