"use client";

import {
  DragDropProvider,
  PointerSensor,
  useDraggable,
  useDragOperation,
  useDroppable,
} from "@dnd-kit/react";
import { ChevronRight, FileText, Folder, NotebookPen } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { useResizableWidth } from "../_lib/use-resizable-width";
import { hasChildFolder, isPathPrefix, samePath } from "../_lib/move-entry";
import type { NoteEntry, StudyNote } from "../mock-notes";
import { ExplorerResizeHandle } from "./explorer-resize-handle";

export type NoteSelection = { noteId: string; path: string[] };

type NoteTreeProps = {
  expansion: ReadonlyMap<string, boolean>;
  onToggle: (key: string, open: boolean) => void;
  notes: Readonly<Record<string, StudyNote>>;
  selectedId: string;
  onSelect: (selection: NoteSelection, button: HTMLButtonElement) => void;
};

/** 드래그 중인 항목에 실어 두는 정보. parentPath 는 지금 들어 있는 폴더(빈 배열이면 루트)다. */
type DragData =
  | { kind: "note"; noteId: string; parentPath: string[] }
  | { kind: "folder"; folderPath: string[]; parentPath: string[] };
/** 드롭 대상(폴더 또는 루트)에 실어 두는 정보. path 가 빈 배열이면 루트다. */
type DropTargetData = { path: string[]; children: NoteEntry[] };

export type MoveRequest =
  | { kind: "note"; noteId: string; target: string[] }
  | { kind: "folder"; folderPath: string[]; target: string[] };

const NOTE_DRAG_TYPE = "note";
const FOLDER_DRAG_TYPE = "folder";
const DRAG_TYPES = [NOTE_DRAG_TYPE, FOLDER_DRAG_TYPE];

/** 닫힌 폴더 위에 이 시간(ms) 이상 머무르면 폴더를 펼친다. */
const AUTO_EXPAND_DELAY = 600;

/**
 * 폴더는 <li> 전체(하위 항목 포함)가 드롭 대상이라 중첩된다.
 * 깊은 폴더일수록 우선순위를 높여 포인터 아래의 가장 안쪽 폴더가 선택되게 하고,
 * 루트(탐색기 전체)는 어떤 폴더보다도 낮게 둔다.
 */
const ROOT_COLLISION_PRIORITY = 1;
const folderCollisionPriority = (depth: number) =>
  ROOT_COLLISION_PRIORITY + depth;

/**
 * 이 깊이까지는 넓게(ms-2) 들여쓰고, 그보다 깊은 단계는 가이드 라인만 유지한 채 좁게 들여쓴다.
 * 깊은 항목은 탐색기 너비를 넓혀서 확인한다.
 */
const MAX_INDENT_DEPTH = 4;

const DROP_HIGHLIGHT = "ring-2 ring-inset ring-interactive";

/** 한글·영문을 사전 순으로, 숫자는 크기 순으로(노트 2 < 노트 10) 비교한다. */
const titleCollator = new Intl.Collator("ko", {
  numeric: true,
  sensitivity: "base",
});

const displayTitle = (note: StudyNote) => note.title.trim() || "제목 없음";

/**
 * 폴더를 먼저 이름순으로 두고, 그 뒤에 노트를 제목의 문자 순서대로 정렬한다.
 * 제목을 고치면 렌더링할 때 다시 정렬되므로 트리에 순서를 따로 저장하지 않는다.
 */
function sortEntries(
  items: NoteEntry[],
  notes: Readonly<Record<string, StudyNote>>,
): NoteEntry[] {
  const folders = items
    .filter(
      (item): item is Extract<NoteEntry, { folder: string }> =>
        "folder" in item,
    )
    .sort((a, b) => titleCollator.compare(a.folder, b.folder));
  const noteItems = items
    .filter((item): item is { noteId: string } => "noteId" in item)
    .filter((item) => notes[item.noteId])
    .sort(
      (a, b) =>
        titleCollator.compare(
          displayTitle(notes[a.noteId]),
          displayTitle(notes[b.noteId]),
        ) || a.noteId.localeCompare(b.noteId),
    );
  return [...folders, ...noteItems];
}

/**
 * 드래그 중인 항목을 이 폴더에 놓았을 때 실제로 위치가 바뀌는지 판단한다.
 * - 이미 들어 있는 폴더면 바뀌지 않는다.
 * - 폴더는 이름 경로로 구분하므로 같은 이름의 폴더가 이미 있는 곳에는 놓을 수 없다.
 * (자기 자신·하위 폴더는 droppable 의 accept 에서 미리 걸러진다.)
 */
function canDrop(data: DragData, target: DropTargetData) {
  if (samePath(data.parentPath, target.path)) return false;
  if (data.kind === "note") return true;
  const name = data.folderPath[data.folderPath.length - 1];
  return (
    !isPathPrefix(data.folderPath, target.path) &&
    !hasChildFolder(target.children, name)
  );
}

/** 드롭 대상이면서 놓았을 때 실제로 옮겨지는 경우에만 강조한다. */
function useDropHighlight(isDropTarget: boolean, target: DropTargetData) {
  const { source } = useDragOperation();
  const data = source?.data as DragData | undefined;
  return isDropTarget && !!data && canDrop(data, target);
}

function NoteList({
  items,
  path,
  ...treeProps
}: NoteTreeProps & { items: NoteEntry[]; path: string[] }) {
  return (
    <ul className="space-y-1">
      {sortEntries(items, treeProps.notes).map((item) =>
        "folder" in item ? (
          <FolderItem
            key={JSON.stringify([...path, item.folder])}
            item={item}
            path={path}
            {...treeProps}
          />
        ) : (
          <NoteItem
            key={item.noteId}
            noteId={item.noteId}
            path={path}
            {...treeProps}
          />
        ),
      )}
    </ul>
  );
}

function FolderItem({
  item,
  path,
  ...treeProps
}: NoteTreeProps & {
  item: Extract<NoteEntry, { folder: string }>;
  path: string[];
}) {
  const { expansion, onToggle } = treeProps;
  const folderPath = [...path, item.folder];
  const key = JSON.stringify(folderPath);
  const open = expansion.get(key) ?? item.expanded ?? false;

  const dropData: DropTargetData = {
    path: folderPath,
    children: item.children,
  };
  const { ref, isDropTarget } = useDroppable<DropTargetData>({
    id: `folder:${key}`,
    // 폴더를 자기 자신이나 하위 폴더 위로 끌면 이 폴더는 대상에서 빠지고 바깥 폴더가 대상이 된다.
    accept: (source) =>
      source.type === NOTE_DRAG_TYPE ||
      (source.type === FOLDER_DRAG_TYPE &&
        !isPathPrefix(
          (source.data as DragData & { kind: "folder" }).folderPath,
          folderPath,
        )),
    collisionPriority: folderCollisionPriority(folderPath.length),
    data: dropData,
  });
  const highlighted = useDropHighlight(isDropTarget, dropData);

  const { ref: dragRef, isDragging } = useDraggable<DragData>({
    id: `folder-drag:${key}`,
    type: FOLDER_DRAG_TYPE,
    data: { kind: "folder", folderPath, parentPath: path },
    // Enter/Space 로 폴더를 여닫을 수 있도록 포인터로만 드래그한다.
    sensors: [PointerSensor],
  });

  // 드래그한 항목을 닫힌 폴더 위에 잠시 올려 두면 펼친다.
  useEffect(() => {
    if (!isDropTarget || open) return;
    const timer = window.setTimeout(
      () => onToggle(key, true),
      AUTO_EXPAND_DELAY,
    );
    return () => window.clearTimeout(timer);
  }, [isDropTarget, open, key, onToggle]);

  return (
    <li
      ref={ref}
      className={`rounded-control ${highlighted ? DROP_HIGHLIGHT : ""}`}
    >
      <button
        ref={dragRef}
        type="button"
        aria-expanded={open}
        onClick={() => onToggle(key, !open)}
        className={`flex w-full items-center gap-2 rounded-control px-2 py-2 text-left text-small font-medium ${highlighted ? "bg-interactive-wash" : "hover:bg-surface-sunken"} ${isDragging ? "bg-surface opacity-80 shadow-lg" : ""}`}
      >
        <ChevronRight
          aria-hidden
          className={`size-3.5 shrink-0 text-foreground-muted ${open ? "rotate-90" : ""}`}
        />
        <Folder aria-hidden className="size-4 shrink-0 text-interactive" />
        <span className="truncate" title={item.folder}>
          {item.folder}
        </span>
      </button>
      {open && (
        <div
          className={`border-s border-border ps-1 ${path.length < MAX_INDENT_DEPTH ? "ms-2" : ""}`}
        >
          {item.children.length ? (
            <NoteList items={item.children} path={folderPath} {...treeProps} />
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

function NoteItem({
  noteId,
  path,
  notes,
  selectedId,
  onSelect,
}: NoteTreeProps & { noteId: string; path: string[] }) {
  const { ref, isDragging } = useDraggable<DragData>({
    id: `note:${noteId}`,
    type: NOTE_DRAG_TYPE,
    data: { kind: "note", noteId, parentPath: path },
    // 기본 KeyboardSensor 는 Enter/Space 로 드래그를 시작해 버튼의 선택 동작을 가로채므로 포인터로만 드래그한다.
    sensors: [PointerSensor],
  });

  const note = notes[noteId];
  if (!note) return null;
  const active = selectedId === note.id;
  const title = displayTitle(note);
  return (
    <li>
      <button
        ref={ref}
        type="button"
        aria-current={active ? "page" : undefined}
        onClick={(event) =>
          onSelect({ noteId: note.id, path }, event.currentTarget)
        }
        className={`flex w-full items-center gap-2 rounded-control px-2 py-2.5 text-left text-small ${active ? "bg-interactive-wash font-semibold" : "hover:bg-surface-sunken"} ${isDragging ? "bg-surface opacity-80 shadow-lg" : ""}`}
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
}

/** 탐색기 전체를 루트 폴더 드롭 대상으로 삼는다. 폴더 위가 아니면 루트로 옮겨진다. */
function RootDropZone({
  tree,
  children,
}: {
  tree: NoteEntry[];
  children: ReactNode;
}) {
  const dropData: DropTargetData = { path: [], children: tree };
  const { ref, isDropTarget } = useDroppable<DropTargetData>({
    id: "root",
    accept: DRAG_TYPES,
    collisionPriority: ROOT_COLLISION_PRIORITY,
    data: dropData,
  });
  const highlighted = useDropHighlight(isDropTarget, dropData);

  return (
    <nav
      ref={ref}
      aria-label="노트 탐색기"
      className={`h-full overflow-y-auto px-4 py-6 ${highlighted ? DROP_HIGHLIGHT : ""}`}
    >
      {children}
    </nav>
  );
}

export function NoteExplorer({
  reading,
  tree,
  onMove,
  ...treeProps
}: NoteTreeProps & {
  reading: boolean;
  tree: NoteEntry[];
  onMove: (request: MoveRequest) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { width, handleProps } = useResizableWidth(containerRef);

  return (
    <div
      ref={containerRef}
      // 너비는 <html> 의 --explorer-width(없으면 256px)를 따르되, 창이 좁아지면 본문에 360px(DETAIL_MIN_WIDTH)를 남기도록 줄어든다.
      // 저장된 값은 그대로 두므로 창을 다시 넓히면 원래 너비로 돌아온다.
      className={`relative h-full w-full shrink-0 md:block md:w-[min(var(--explorer-width,256px),max(224px,100%-360px))] ${reading ? "hidden" : "block"}`}
    >
      <DragDropProvider
        onDragEnd={(event) => {
          const { source, target } = event.operation;
          if (event.canceled || !source || !target) return;
          const data = source.data as DragData;
          const dropTarget = target.data as DropTargetData;
          if (!canDrop(data, dropTarget)) return;
          onMove(
            data.kind === "note"
              ? { kind: "note", noteId: data.noteId, target: dropTarget.path }
              : {
                  kind: "folder",
                  folderPath: data.folderPath,
                  target: dropTarget.path,
                },
          );
        }}
      >
        <RootDropZone tree={tree}>
          <h1 className="mb-5 flex items-center gap-2 px-2 font-display text-h3 font-semibold">
            <NotebookPen aria-hidden className="size-5 text-interactive" />
            노트
          </h1>
          <NoteList items={tree} path={[]} {...treeProps} />
        </RootDropZone>
      </DragDropProvider>
      <ExplorerResizeHandle width={width} handleProps={handleProps} />
    </div>
  );
}
