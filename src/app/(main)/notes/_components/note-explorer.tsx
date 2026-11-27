"use client";

import { ChevronRight, FileText, Folder, NotebookPen } from "lucide-react";
import { useRef } from "react";
import { useResizableWidth } from "../_lib/use-resizable-width";
import { entries, type StudyNote } from "../mock-notes";
import { ExplorerResizeHandle } from "./explorer-resize-handle";

export type NoteSelection = { noteId: string; path: string[] };

type NoteTreeProps = {
  expansion: ReadonlyMap<string, boolean>;
  onToggle: (key: string, open: boolean) => void;
  notes: Readonly<Record<string, StudyNote>>;
  selectedId: string;
  onSelect: (selection: NoteSelection, button: HTMLButtonElement) => void;
};

/**
 * 이 깊이까지는 넓게(ms-2) 들여쓰고, 그보다 깊은 단계는 가이드 라인만 유지한 채 좁게 들여쓴다.
 * 깊은 항목은 탐색기 너비를 넓혀서 확인한다.
 */
const MAX_INDENT_DEPTH = 4;

function NoteList({
  items,
  path,
  notes,
  selectedId,
  onSelect,
  expansion,
  onToggle,
}: NoteTreeProps & { items: typeof entries; path: string[] }) {
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        if ("folder" in item) {
          const folderPath = [...path, item.folder];
          const key = JSON.stringify(folderPath);
          const open = expansion.get(key) ?? item.expanded ?? false;
          return (
            <li key={key}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => onToggle(key, !open)}
                className="flex w-full items-center gap-2 rounded-control px-2 py-2 text-left text-small font-medium hover:bg-surface-sunken"
              >
                <ChevronRight
                  aria-hidden
                  className={`size-3.5 shrink-0 text-foreground-muted ${open ? "rotate-90" : ""}`}
                />
                <Folder
                  aria-hidden
                  className="size-4 shrink-0 text-interactive"
                />
                <span className="truncate" title={item.folder}>
                  {item.folder}
                </span>
              </button>
              {open && (
                <div
                  className={`border-s border-border ps-1 ${path.length < MAX_INDENT_DEPTH ? "ms-2" : ""}`}
                >
                  {item.children.length ? (
                    <NoteList
                      items={item.children}
                      path={folderPath}
                      notes={notes}
                      selectedId={selectedId}
                      onSelect={onSelect}
                      expansion={expansion}
                      onToggle={onToggle}
                    />
                  ) : (
                    <p className="px-2 py-2 text-caption text-foreground-muted">
                      빈 폴더
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        }
        const note = notes[item.noteId];
        if (!note) return null;
        const active = selectedId === note.id;
        const title = note.title.trim() || "제목 없음";
        return (
          <li key={note.id}>
            <button
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={(event) =>
                onSelect({ noteId: note.id, path }, event.currentTarget)
              }
              className={`flex w-full items-center gap-2 rounded-control px-2 py-2.5 text-left text-small ${active ? "bg-interactive-wash font-semibold" : "hover:bg-surface-sunken"}`}
            >
              <FileText
                aria-hidden
                className="size-4 shrink-0 text-foreground-muted"
              />
              <span className="truncate" title={title}>
                {title}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function NoteExplorer({
  reading,
  ...treeProps
}: NoteTreeProps & { reading: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { width, handleProps } = useResizableWidth(containerRef);

  return (
    <div
      ref={containerRef}
      // 너비는 <html> 의 --explorer-width(없으면 256px)를 따르되, 창이 좁아지면 본문에 360px(DETAIL_MIN_WIDTH)를 남기도록 줄어든다.
      // 저장된 값은 그대로 두므로 창을 다시 넓히면 원래 너비로 돌아온다.
      className={`relative h-full w-full shrink-0 md:block md:w-[min(var(--explorer-width,256px),max(224px,100%-360px))] ${reading ? "hidden" : "block"}`}
    >
      <nav
        aria-label="노트 탐색기"
        className="h-full overflow-y-auto px-4 py-6"
      >
        <h1 className="mb-5 flex items-center gap-2 px-2 font-display text-h3 font-semibold">
          <NotebookPen aria-hidden className="size-5 text-interactive" />
          노트
        </h1>
        <NoteList items={entries} path={[]} {...treeProps} />
      </nav>
      <ExplorerResizeHandle width={width} handleProps={handleProps} />
    </div>
  );
}
