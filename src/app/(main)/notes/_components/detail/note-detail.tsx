"use client";

import type { Editor, JSONContent } from "@tiptap/react";
import {
  ArrowLeft,
  Check,
  Copy,
  PencilLine,
  ShoppingBasket,
} from "lucide-react";
import dynamic from "next/dynamic";
import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
} from "react";
import { Button, Skeleton, toast } from "@/components/ui";
import type { NoteContentDto, NoteDto } from "@/shared/schemas/notes";
import {
  useAutoSave,
  type SaveStatus,
} from "../../_hooks/editor/use-auto-save";
import {
  captureViewportAnchor,
  restoreViewportAnchor,
  type ViewportAnchor,
} from "../../_lib/editor-viewport";
import { NoteToc } from "./note-toc";

// Tiptap 은 렌더 중 Math.random() 을 호출하므로 서버 프리렌더에서 제외한다.
const NoteEditor = dynamic(
  () => import("../editor/note-editor").then((module) => module.NoteEditor),
  { ssr: false, loading: () => <EditorSkeleton /> },
);

export type NotePatch = { title: string; content: NoteContentDto };

/** 저장 대기 중인 변경분. 본문은 변경 여부만 기록한다. */
type Draft = { title: string; contentChanged: boolean };

const updatedFormat = new Intl.DateTimeFormat("ko-KR", {
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const statusText: Record<SaveStatus, string> = {
  idle: "",
  pending: "저장 대기 중…",
  saving: "저장 중…",
  saved: "저장됨",
  error: "저장하지 못했어요",
};

/** 글자를 입력하거나 메뉴·목록을 키보드로 조작하는 중인지 */
function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return (
    target.closest(
      'input, textarea, select, [role="menu"], [role="listbox"], [role="combobox"]',
    ) !== null
  );
}

function EditorSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4 py-7">
      <Skeleton className="h-7 w-1/2" />
      <Skeleton className="h-5 w-full" />
      <Skeleton className="h-5 w-11/12" />
      <Skeleton className="h-5 w-3/4" />
    </div>
  );
}

/**
 * 노트 상세. 노트를 바꾸면 부모가 key 로 리마운트하므로
 * 에디터·편집 모드·제목 입력값은 노트마다 새로 시작한다.
 */
export function NoteDetail({
  note,
  path,
  reading,
  titleRef,
  isNew = false,
  onBack,
  onSave,
  onToggleBasket,
}: {
  note: NoteDto;
  path: string[];
  reading: boolean;
  titleRef: Ref<HTMLHeadingElement>;
  /** 방금 만든 노트면 편집 모드로 열고 제목 입력란에 포커스한다. */
  isNew?: boolean;
  onBack: () => void;
  onSave: (id: string, patch: Partial<NotePatch>) => void | Promise<void>;
  onToggleBasket: (id: string, inBasket: boolean) => void;
}) {
  const titleInputId = useId();
  const [editing, setEditing] = useState(isNew);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(note.title);
  // 탐색기에서 이름을 바꾸는 등 바깥에서 제목이 바뀌면 입력값도 맞춘다.
  // 자동 저장 응답으로 바뀐 경우(서버가 trim 한 값)는 그사이 더 입력했을 수 있으므로 덮어쓰지 않는다.
  const [syncedTitle, setSyncedTitle] = useState(note.title);
  const [sentTitle, setSentTitle] = useState<string | null>(null);
  if (note.title !== syncedTitle) {
    setSyncedTitle(note.title);
    if (note.title !== sentTitle?.trim()) setTitle(note.title);
  }
  const [editor, setEditor] = useState<Editor | null>(null);
  const { status, schedule, flush } = useAutoSave<Draft>(
    ({ title, contentChanged }) => {
      const patch: Partial<NotePatch> = {};
      if (title !== undefined) {
        patch.title = title;
        setSentTitle(title);
      }
      // 키 입력마다가 아니라 실제로 저장할 때 한 번만 JSON 으로 변환한다.
      if (contentChanged && editor) {
        patch.content = editor.getJSON() as NoteContentDto;
      }
      return onSave(note.id, patch);
    },
  );

  // 새 노트는 열리자마자 제목을 입력할 수 있게 한다.
  // 노트가 바뀌면 key 로 리마운트되므로 노트마다 한 번만 실행된다.
  useEffect(() => {
    if (isNew) titleInputRef.current?.focus({ preventScroll: true });
  }, [isNew]);

  // 편집 툴바가 생기거나 사라지면 본문이 밀리므로, 전환 직전에 보던 위치를 기록했다가
  // 화면을 그리기 전에 같은 블록이 같은 자리에 오도록 되돌린다.
  const anchorRef = useRef<ViewportAnchor | null>(null);
  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    anchorRef.current = null;
    if (anchor && editor) restoreViewportAnchor(editor, anchor);
  }, [editor, editing]);

  function toggleEditing() {
    if (editing) void flush();
    if (editor) anchorRef.current = captureViewportAnchor(editor);
    setEditing(!editing);
  }

  // 읽기 모드에서 E 를 누르면 편집 모드로 들어간다.
  const sectionRef = useRef<HTMLElement>(null);
  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (editing || !editor) return;
    // 한글 입력 상태에서도 동작하도록 key 대신 물리 키(code)로 본다.
    if (event.code !== "KeyE" || event.repeat || event.isComposing) return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
      return;
    if (isTypingTarget(event.target)) return;
    // 모달이 열려 있으면 그쪽 조작으로 본다.
    if (document.querySelector("dialog[open]")) return;
    // 모바일에서 노트 목록을 보고 있어 상세가 숨겨진 경우.
    if (!sectionRef.current?.getClientRects().length) return;

    event.preventDefault();
    toggleEditing();
  });

  useEffect(() => {
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  async function copyBody() {
    if (!editor) return;
    try {
      await navigator.clipboard.writeText(editor.getMarkdown());
      toast.success("본문을 Markdown으로 복사했어요");
    } catch {
      toast.error("본문을 복사하지 못했어요");
    }
  }

  const displayTitle = title.trim() || "제목 없음";

  return (
    <section
      ref={sectionRef}
      aria-labelledby="note-title"
      className={`h-full min-w-0 flex-1 overflow-y-auto bg-surface md:block ${reading ? "block" : "hidden"}`}
    >
      <div className="mx-auto max-w-3xl px-5 py-5 md:px-8 md:py-8 lg:px-12">
        <button
          type="button"
          className="mb-5 flex items-center gap-2 text-small text-interactive md:hidden"
          onClick={onBack}
        >
          <ArrowLeft aria-hidden className="size-4" />
          노트 목록
        </button>
        {/* 스크롤해도 상단에 고정. 좌우 패딩만큼 배경을 넓혀 본문이 비치지 않게 한다. */}
        <div
          data-sticky-chrome
          className="sticky top-0 z-20 -mx-5 flex h-14 items-center justify-between gap-3 bg-surface/95 px-5 backdrop-blur md:-mx-8 md:px-8 lg:-mx-12 lg:px-12"
        >
          <p className="min-w-0 truncate text-small text-foreground-muted">
            {["노트", ...path].join(" › ")}
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <NoteToc editor={editor} />
            <Button
              variant="ghost"
              size="sm"
              disabled={!editor}
              onClick={copyBody}
              title="본문을 Markdown으로 복사"
            >
              <Copy aria-hidden className="size-4" />
              <span className="hidden sm:inline">본문 복사</span>
              <span className="sr-only sm:hidden">본문 복사</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={note.inBasket}
              onClick={() => onToggleBasket(note.id, !note.inBasket)}
              title={
                note.inBasket ? "복습 바구니에서 빼기" : "복습 바구니에 담기"
              }
            >
              <ShoppingBasket
                aria-hidden
                className={`size-4 ${note.inBasket ? "fill-current text-interactive" : ""}`}
              />
              <span className="hidden sm:inline">
                {note.inBasket ? "바구니에 담김" : "바구니 담기"}
              </span>
              <span className="sr-only sm:hidden">복습 바구니</span>
            </Button>
            <Button
              variant={editing ? "primary" : "secondary"}
              size="sm"
              disabled={!editor}
              onClick={toggleEditing}
              title={editing ? undefined : "편집 (E)"}
              aria-keyshortcuts={editing ? undefined : "E"}
            >
              {editing ? (
                <Check aria-hidden className="size-4" />
              ) : (
                <PencilLine aria-hidden className="size-4" />
              )}
              {editing ? "완료" : "편집"}
            </Button>
          </div>
        </div>
        <header className="border-b border-border pt-3 pb-6">
          {editing ? (
            <>
              <label htmlFor={titleInputId} className="sr-only">
                노트 제목
              </label>
              <h2 id="note-title" className="sr-only">
                {displayTitle}
              </h2>
              <input
                ref={titleInputRef}
                id={titleInputId}
                value={title}
                placeholder="제목 없음"
                onChange={(event) => {
                  setTitle(event.target.value);
                  schedule({ title: event.target.value });
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    editor?.commands.focus("start");
                  }
                }}
                className="w-full rounded-control bg-transparent font-display text-h3 font-semibold tracking-tight outline-none placeholder:text-foreground-subtle focus-visible:ring-3 focus-visible:ring-interactive-wash md:text-h2"
              />
            </>
          ) : (
            <h2
              id="note-title"
              ref={titleRef}
              tabIndex={-1}
              className="font-display text-h3 font-semibold tracking-tight md:text-h2"
            >
              {displayTitle}
            </h2>
          )}

          <p className="mt-2 flex flex-wrap gap-x-2 text-caption text-foreground-muted">
            <time dateTime={note.updatedAt} suppressHydrationWarning>
              {updatedFormat.format(new Date(note.updatedAt))} 수정
            </time>
            <span
              role="status"
              className={status === "error" ? "text-danger" : undefined}
            >
              {statusText[status]}
            </span>
          </p>
        </header>

        <NoteEditor
          content={note.content as JSONContent}
          editing={editing}
          onChange={() => schedule({ contentChanged: true })}
          onReady={setEditor}
        />
      </div>
    </section>
  );
}
