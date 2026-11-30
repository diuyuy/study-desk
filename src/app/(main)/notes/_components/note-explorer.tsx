"use client";

import {
  DragDropProvider,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
} from "@dnd-kit/react";
import {
  ChevronRight,
  FilePlus,
  FileText,
  Folder,
  FolderPlus,
  type LucideIcon,
  NotebookPen,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button, Skeleton, Tooltip } from "@/components/ui";
import type { NoteSummaryDto } from "@/shared/schemas/notes";
import { useContextMenu } from "../../_hooks/use-context-menu";
import {
  canDrop,
  type DragData,
  type DropTargetData,
  useDropHighlight,
} from "../_hooks/use-drop-highlight";
import { useEntrySelection } from "../_hooks/use-entry-selection";
import { useResizableWidth } from "../_hooks/use-resizable-width";
import {
  type EntryKey,
  folderKey,
  noteKey,
  type TopLevelSelection,
  topLevelSelection,
} from "../_lib/entry-selection";
import { hasChildFolder, isPathPrefix } from "../_lib/move-entry";
import {
  displayTitle,
  type FolderEntry,
  type NoteEntry,
  sortEntries,
} from "../_lib/note-tree";
import { DeleteDialog, type DeleteTarget } from "./delete-dialog";
import { DragPreview } from "./drag-preview";
import { EntryContextMenu } from "./entry-context-menu";
import { ExplorerResizeHandle } from "./explorer-resize-handle";
import { NoteSearchResults } from "./note-search-results";
import { RenameInput } from "./rename-input";

export type { DeleteTarget } from "./delete-dialog";

export type NoteSelection = { noteId: string; path: string[] };

type NoteTreeProps = {
  expansion: ReadonlyMap<string, boolean>;
  onToggle: (key: string, open: boolean) => void;
  notes: Readonly<Record<string, NoteSummaryDto>>;
  selectedId: string;
  onSelect: (selection: NoteSelection, button: HTMLButtonElement) => void;
  /** `target` 폴더(빈 배열이면 루트)에 새 노트를 만든다. */
  onCreateNote: (target: string[]) => void;
  /** `target` 폴더(빈 배열이면 루트)에 새 폴더를 만든다. */
  onCreateFolder: (target: string[]) => void;
  onRenameFolder: (folderPath: string[], name: string) => void;
  /** 이 경로 키의 폴더가 나타나면 바로 이름 변경 입력창을 띄운다. (새로 만든 폴더) */
  renameRequest: string | null;
  onRenameRequestHandled: () => void;
  onRenameNote: (noteId: string, title: string) => void;
  /** 노트를 복습 바구니에 담거나 뺀다. */
  onToggleBasket: (noteId: string, inBasket: boolean) => void;
  /** 다중 선택에 들어 있는 항목인지 */
  isEntrySelected: (key: EntryKey) => boolean;
  /** 항목 클릭을 다중 선택에 먼저 넘긴다. ⌘/Ctrl·Shift 클릭이라 선택으로 처리했으면 true. */
  onEntryClick: (event: MouseEvent, key: EntryKey) => boolean;
  /** 다중 선택된 항목 수 */
  selectionCount: number;
  /** 다중 선택 전체의 삭제 확인 창을 띄운다. */
  onRequestSelectionDelete: (button: HTMLButtonElement | null) => void;
  /** 2개 이상 선택했을 때, 선택된 항목을 끌면 대신 실을 선택 전체의 드래그 정보 */
  selectionDrag: (DragData & { kind: "selection" }) | null;
  /** 선택 전체를 끌고 있는 중. 원래 자리의 선택 항목을 흐리게 보여 준다. */
  selectionDragging: boolean;
  /** 삭제 확인 창을 띄운다. button 은 취소했을 때 포커스를 되돌릴 항목 버튼이다. */
  onRequestDelete: (
    target: DeleteTarget,
    button: HTMLButtonElement | null,
  ) => void;
};

export type MoveRequest =
  | { kind: "note"; noteId: string; target: string[] }
  | { kind: "folder"; folderPath: string[]; target: string[] }
  /** 다중 선택(가장 위 항목만)을 한꺼번에 옮긴다. */
  | { kind: "selection"; selection: TopLevelSelection; target: string[] };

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

const DROP_HIGHLIGHT = "ring-2 ring-inset ring-interactive";

/** 다중 선택된 항목. 열린 노트(bg-interactive-wash)와 구분되도록 테두리를 더한다. */
const SELECTED = "bg-interactive-wash ring-1 ring-inset ring-interactive";

/** 화면에는 색으로만 드러나는 선택 상태를 스크린리더에 알린다. */
const SelectedLabel = () => <span className="sr-only">(선택됨)</span>;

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
            siblings={items}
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
  siblings,
  ...treeProps
}: NoteTreeProps & {
  item: FolderEntry;
  path: string[];
  siblings: NoteEntry[];
}) {
  const {
    expansion,
    onToggle,
    onCreateNote,
    onCreateFolder,
    onRenameFolder,
    onRequestDelete,
    renameRequest,
    onRenameRequestHandled,
    isEntrySelected,
    onEntryClick,
    selectionCount,
    onRequestSelectionDelete,
    selectionDrag,
    selectionDragging,
  } = treeProps;
  const { buttonRef, menuAt, openMenu, handleOpenChange, focusButton } =
    useContextMenu();
  const folderPath = [...path, item.folder];
  const key = JSON.stringify(folderPath);
  // 새로 만든 폴더는 이름 변경 입력창을 띄운 채로 나타난다.
  const [renaming, setRenaming] = useState(() => renameRequest === key);

  // 요청을 비워 두지 않으면 상위 폴더를 접었다 펼 때 다시 입력창이 뜬다.
  useEffect(() => {
    if (renameRequest === key) onRenameRequestHandled();
  }, [renameRequest, key, onRenameRequestHandled]);
  const open = expansion.get(key) ?? false;
  const entryKey = folderKey(item.id);
  const selected = isEntrySelected(entryKey);

  const dropData: DropTargetData = {
    path: folderPath,
    children: item.children,
  };
  const { ref, isDropTarget } = useDroppable<DropTargetData>({
    id: `folder:${key}`,
    // 폴더를 자기 자신이나 하위 폴더 위로 끌면 이 폴더는 대상에서 빠지고 바깥 폴더가 대상이 된다.
    // 여러 항목을 끌 때도 선택한 폴더 중 하나라도 이 폴더(또는 상위)면 대상에서 빠진다.
    // 드래그 종류는 source.type 이 아니라 data.kind 로 판단한다.
    // (useDraggable 은 type 을 처음 만들 때만 쓰고 바뀌어도 반영하지 않지만 data 는 매번 반영한다)
    accept: (source) => {
      if (!DRAG_TYPES.includes(String(source.type))) return false;
      const data = source.data as DragData;
      if (data.kind === "note") return true;
      const draggedFolders =
        data.kind === "folder" ? [data.folderPath] : data.selection.folderPaths;
      return !draggedFolders.some((dragged) =>
        isPathPrefix(dragged, folderPath),
      );
    },
    collisionPriority: folderCollisionPriority(folderPath.length),
    data: dropData,
  });
  const highlighted = useDropHighlight(isDropTarget, dropData);

  // 선택된 폴더를 끌면 선택 전체를 함께 옮긴다.
  const dragSelection = selected ? selectionDrag : null;
  const { ref: dragRef, isDragging } = useDraggable<DragData>({
    id: `folder-drag:${key}`,
    // type 은 처음 값으로 고정되므로 바뀌지 않는 값만 쓰고, 선택 여부는 data 로 구분한다.
    type: FOLDER_DRAG_TYPE,
    data: dragSelection ?? { kind: "folder", folderPath, parentPath: path },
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
      {renaming ? (
        <RenameInput
          leading={
            <>
              <ChevronRight
                aria-hidden
                className="size-3.5 shrink-0 text-foreground-muted"
              />
              <Folder
                aria-hidden
                className="size-4 shrink-0 text-interactive"
              />
            </>
          }
          label="폴더 이름"
          initialValue={item.folder}
          // 폴더는 이름 경로로 구분하므로 같은 위치에 같은 이름의 폴더를 둘 수 없다.
          validate={(name) =>
            hasChildFolder(siblings, name)
              ? "같은 이름의 폴더가 이미 있어요."
              : null
          }
          onSubmit={(name) => {
            setRenaming(false);
            onRenameFolder(folderPath, name);
          }}
          onCancel={() => {
            setRenaming(false);
            focusButton();
          }}
        />
      ) : (
        <button
          ref={(node) => {
            dragRef(node);
            buttonRef.current = node;
          }}
          type="button"
          aria-expanded={open}
          onClick={(event) => {
            if (!onEntryClick(event, entryKey)) onToggle(key, !open);
          }}
          onContextMenu={openMenu}
          className={`flex w-full items-center gap-2 rounded-control px-2 py-2 text-left text-small font-medium ${highlighted ? "bg-interactive-wash" : selected ? SELECTED : menuAt ? "bg-surface-sunken" : "hover:bg-surface-sunken"} ${isDragging || (selected && selectionDragging) ? "opacity-50" : ""}`}
        >
          <ChevronRight
            aria-hidden
            className={`size-3.5 shrink-0 text-foreground-muted ${open ? "rotate-90" : ""}`}
          />
          <Folder aria-hidden className="size-4 shrink-0 text-interactive" />
          <span className="truncate" title={item.folder}>
            {item.folder}
          </span>
          {selected && <SelectedLabel />}
        </button>
      )}
      <EntryContextMenu
        label={`${item.folder} 폴더 메뉴`}
        menuAt={menuAt}
        onOpenChange={handleOpenChange}
        onCreateNote={() => onCreateNote(folderPath)}
        onCreateFolder={() => onCreateFolder(folderPath)}
        onRename={() => setRenaming(true)}
        onDelete={() =>
          onRequestDelete({ kind: "folder", folderPath }, buttonRef.current)
        }
        bulkDelete={
          selected && selectionCount > 1
            ? {
                count: selectionCount,
                onDelete: () => onRequestSelectionDelete(buttonRef.current),
              }
            : undefined
        }
      />
      {open && (
        <div className="ms-2 border-s border-border ps-1">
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
  onRenameNote,
  onToggleBasket,
  onRequestDelete,
  isEntrySelected,
  onEntryClick,
  selectionCount,
  onRequestSelectionDelete,
  selectionDrag,
  selectionDragging,
}: NoteTreeProps & { noteId: string; path: string[] }) {
  const { buttonRef, menuAt, openMenu, handleOpenChange, focusButton } =
    useContextMenu();
  const [renaming, setRenaming] = useState(false);
  const entryKey = noteKey(noteId);
  const selected = isEntrySelected(entryKey);
  // 선택된 노트를 끌면 선택 전체를 함께 옮긴다.
  const dragSelection = selected ? selectionDrag : null;
  const { ref, isDragging } = useDraggable<DragData>({
    id: `note:${noteId}`,
    // type 은 처음 값으로 고정되므로 바뀌지 않는 값만 쓰고, 선택 여부는 data 로 구분한다.
    type: NOTE_DRAG_TYPE,
    data: dragSelection ?? { kind: "note", noteId, parentPath: path },
    // 기본 KeyboardSensor 는 Enter/Space 로 드래그를 시작해 버튼의 선택 동작을 가로채므로 포인터로만 드래그한다.
    sensors: [PointerSensor],
  });

  const note = notes[noteId];
  if (!note) return null;
  const active = selectedId === note.id;
  const title = displayTitle(note);
  const icon = (
    <FileText aria-hidden className="size-4 shrink-0 text-foreground-muted" />
  );
  return (
    <li>
      {renaming ? (
        <RenameInput
          leading={icon}
          label="노트 제목"
          initialValue={note.title}
          onSubmit={(value) => {
            setRenaming(false);
            onRenameNote(note.id, value);
          }}
          onCancel={() => {
            setRenaming(false);
            focusButton();
          }}
        />
      ) : (
        <button
          ref={(node) => {
            ref(node);
            buttonRef.current = node;
          }}
          type="button"
          aria-current={active ? "page" : undefined}
          onClick={(event) => {
            if (onEntryClick(event, entryKey)) return;
            onSelect({ noteId: note.id, path }, event.currentTarget);
          }}
          onContextMenu={openMenu}
          className={`flex w-full items-center gap-2 rounded-control px-2 py-2.5 text-left text-small ${active ? "font-semibold" : ""} ${selected ? SELECTED : active ? "bg-interactive-wash" : menuAt ? "bg-surface-sunken" : "hover:bg-surface-sunken"} ${isDragging || (selected && selectionDragging) ? "opacity-50" : ""}`}
        >
          {icon}
          <span className="truncate" title={title}>
            {title}
          </span>
          {selected && <SelectedLabel />}
        </button>
      )}
      <EntryContextMenu
        label={`${title} 노트 메뉴`}
        menuAt={menuAt}
        onOpenChange={handleOpenChange}
        basket={{
          inBasket: note.inBasket,
          onToggle: () => onToggleBasket(note.id, !note.inBasket),
        }}
        onRename={() => setRenaming(true)}
        onDelete={() =>
          onRequestDelete({ kind: "note", noteId: note.id }, buttonRef.current)
        }
        bulkDelete={
          selected && selectionCount > 1
            ? {
                count: selectionCount,
                onDelete: () => onRequestSelectionDelete(buttonRef.current),
              }
            : undefined
        }
      />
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

function ExplorerActionButton({
  ref,
  icon: Icon,
  label,
  onClick,
  expanded,
  controls,
}: {
  ref?: Ref<HTMLButtonElement>;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  /** 있으면 여닫는 버튼으로 보고 열린 상태를 표시한다. */
  expanded?: boolean;
  controls?: string;
}) {
  return (
    <Tooltip content={label} side="bottom">
      <button
        ref={ref}
        type="button"
        aria-label={label}
        aria-expanded={expanded}
        aria-controls={expanded ? controls : undefined}
        onClick={onClick}
        className={`grid size-8 shrink-0 place-items-center rounded-control transition-colors hover:bg-surface-sunken hover:text-foreground ${expanded ? "bg-surface-sunken text-foreground" : "text-foreground-muted"}`}
      >
        <Icon aria-hidden className="size-4" />
      </button>
    </Tooltip>
  );
}

/** 다중 선택 중에 버튼 줄 자리에 보여 주는 바: "N개 선택됨 · 삭제 · 선택 해제" */
function SelectionBar({
  count,
  onDelete,
  onClear,
}: {
  count: number;
  onDelete: (button: HTMLButtonElement) => void;
  onClear: () => void;
}) {
  return (
    <div
      role="toolbar"
      aria-label="선택한 항목"
      className="mb-3 flex items-center gap-1 rounded-control bg-interactive-wash ps-3 pe-1"
    >
      <p aria-live="polite" className="me-auto text-small font-medium">
        {count}개 선택됨
      </p>
      <Tooltip content="선택한 항목 삭제" side="bottom">
        <button
          type="button"
          aria-label="선택한 항목 삭제"
          onClick={(event) => onDelete(event.currentTarget)}
          className="grid size-8 shrink-0 place-items-center rounded-control text-foreground-muted transition-colors hover:bg-danger-wash hover:text-danger"
        >
          <Trash2 aria-hidden className="size-4" />
        </button>
      </Tooltip>
      <Tooltip content="선택 해제 (Esc)" side="bottom">
        <button
          type="button"
          aria-label="선택 해제"
          onClick={onClear}
          className="grid size-8 shrink-0 place-items-center rounded-control text-foreground-muted transition-colors hover:bg-surface-sunken hover:text-foreground"
        >
          <X aria-hidden className="size-4" />
        </button>
      </Tooltip>
    </div>
  );
}

/** 탐색기 상단의 제목 검색창. Esc 나 우측 ✕ 버튼으로 닫는다. */
function ExplorerSearchInput({
  id,
  inputRef,
  query,
  onQueryChange,
  onClose,
}: {
  id: string;
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (query: string) => void;
  onClose: () => void;
}) {
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  return (
    <div id={id} className="relative mb-3 px-1">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-foreground-muted"
      />
      <input
        ref={inputRef}
        type="search"
        value={query}
        aria-label="노트 제목 검색"
        placeholder="제목 검색"
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={handleKeyDown}
        className="h-9 w-full rounded-control border border-border-strong bg-surface ps-8 pe-8 text-small text-foreground placeholder:text-foreground-subtle hover:border-foreground-subtle focus-visible:border-interactive focus-visible:ring-3 focus-visible:ring-interactive-wash focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {/* 모바일처럼 Esc 키가 없는 환경에서도 검색창을 닫을 수 있게 항상 보여 준다. */}
      <button
        type="button"
        aria-label="검색 닫기"
        onClick={onClose}
        className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-control text-foreground-muted hover:bg-surface-sunken hover:text-foreground"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}

export function NoteExplorer({
  reading,
  tree,
  folderPathById,
  status,
  onRetry,
  onMove,
  onDelete,
  ...treeProps
}: Omit<
  NoteTreeProps,
  | "onRequestDelete"
  | "isEntrySelected"
  | "onEntryClick"
  | "selectionCount"
  | "onRequestSelectionDelete"
  | "selectionDrag"
  | "selectionDragging"
> & {
  reading: boolean;
  tree: NoteEntry[];
  /** 검색 결과에 노트의 폴더 경로를 보여 줄 때 쓴다. */
  folderPathById: ReadonlyMap<string, string[]>;
  /** 트리를 불러오는 중이거나 실패했으면 목록 대신 안내를 보여 준다. */
  status: "pending" | "error" | "success";
  onRetry: () => void;
  onMove: (request: MoveRequest) => void;
  /** 노트나 폴더(하위 항목째)를 지운다. 사용자가 확인 창에서 삭제를 누른 뒤에 호출된다. */
  onDelete: (target: DeleteTarget) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { width, handleProps } = useResizableWidth(containerRef);
  const [deleteTarget, setDeleteTarget] = useState<{
    target: DeleteTarget;
    button: HTMLButtonElement | null;
  } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchId = useId();
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searching = searchOpen && query.trim() !== "";
  const selection = useEntrySelection({
    tree,
    notes: treeProps.notes,
    folderPathById,
    expansion: treeProps.expansion,
    activeKey: treeProps.selectedId ? noteKey(treeProps.selectedId) : null,
  });
  /** 지금 끌고 있는 항목. 드래그 중이 아니면 null */
  const [activeDrag, setActiveDrag] = useState<DragData | null>(null);
  const selectionDrag = useMemo<NoteTreeProps["selectionDrag"]>(
    () =>
      selection.selected.size > 1
        ? {
            kind: "selection",
            selection: topLevelSelection(tree, selection.selected),
            count: selection.selected.size,
          }
        : null,
    [tree, selection.selected],
  );

  /**
   * 다중 선택은 Esc 로 해제한다.
   * 항목을 옮기면 버튼이 다른 폴더 아래에 새로 그려지며 포커스가 <body> 로 빠지므로,
   * 탐색기가 아니라 document 에서 받는다. 단 포커스가 탐색기 안이나 <body> 일 때만 처리해
   * 편집기·메뉴·확인 창의 Esc 는 건드리지 않는다. (이름 변경·검색 입력창이 먼저 처리한 Esc 도 건너뛴다)
   */
  const hasSelection = selection.selected.size > 0;
  const clearSelection = selection.clear;
  useEffect(() => {
    if (!hasSelection) return;
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        event.isComposing
      ) {
        return;
      }
      const { target } = event;
      const inExplorer =
        target instanceof Node && !!containerRef.current?.contains(target);
      if (target !== document.body && !inExplorer) return;
      event.preventDefault();
      clearSelection();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [hasSelection, clearSelection]);

  function openSearch() {
    // 검색 결과 목록에서는 다중 선택을 지원하지 않으므로 선택을 비운다.
    selection.clear();
    setSearchOpen(true);
    requestAnimationFrame(() => searchInputRef.current?.focus());
  }

  /** 검색창을 닫으면 검색어도 비우고 트리로 돌아간다. */
  function closeSearch({ restoreFocus = false } = {}) {
    setSearchOpen(false);
    setQuery("");
    if (restoreFocus) {
      requestAnimationFrame(() => searchButtonRef.current?.focus());
    }
  }

  function requestDelete(
    target: DeleteTarget,
    button: HTMLButtonElement | null,
  ) {
    setDeleteTarget({ target, button });
  }

  /** 선택한 항목 중 가장 위 항목만 지운다. 하위 항목은 상위 폴더와 함께 지워진다. */
  function requestSelectionDelete(button: HTMLButtonElement | null) {
    if (selection.selected.size === 0) return;
    requestDelete(
      { kind: "selection", ...topLevelSelection(tree, selection.selected) },
      button,
    );
  }

  function cancelDelete() {
    const button = deleteTarget?.button;
    setDeleteTarget(null);
    // 확인 창을 띄울 때 포커스가 메뉴에 있었으므로 직접 항목 버튼으로 되돌린다.
    requestAnimationFrame(() => {
      if (button?.isConnected) button.focus();
    });
  }

  function confirmDelete() {
    if (deleteTarget) onDelete(deleteTarget.target);
    setDeleteTarget(null);
  }

  return (
    <div
      ref={containerRef}
      // 너비는 <html> 의 --explorer-width(없으면 256px)를 따르되, 창이 좁아지면 본문에 360px(DETAIL_MIN_WIDTH)를 남기도록 줄어든다.
      // 저장된 값은 그대로 두므로 창을 다시 넓히면 원래 너비로 돌아온다.
      className={`relative h-full w-full shrink-0 md:block md:w-[min(var(--explorer-width,256px),max(224px,100%-360px))] ${reading ? "hidden" : "block"}`}
    >
      <DragDropProvider
        onDragStart={(event) =>
          setActiveDrag((event.operation.source?.data as DragData) ?? null)
        }
        onDragEnd={(event) => {
          setActiveDrag(null);
          const { source, target } = event.operation;
          if (event.canceled || !source || !target) return;
          const data = source.data as DragData;
          const dropTarget = target.data as DropTargetData;
          if (!canDrop(data, dropTarget)) return;
          const { path } = dropTarget;
          onMove(
            data.kind === "selection"
              ? { kind: "selection", selection: data.selection, target: path }
              : data.kind === "note"
                ? { kind: "note", noteId: data.noteId, target: path }
                : { kind: "folder", folderPath: data.folderPath, target: path },
          );
        }}
      >
        <RootDropZone tree={tree}>
          <h1 className="mb-3 flex items-center gap-2 px-2 font-display text-h3 font-semibold">
            <NotebookPen aria-hidden className="size-5 text-interactive" />
            노트
          </h1>
          {selection.selected.size > 0 ? (
            <SelectionBar
              count={selection.selected.size}
              onDelete={requestSelectionDelete}
              onClear={selection.clear}
            />
          ) : (
            <div className="mb-3 flex items-center gap-1 px-1">
              <ExplorerActionButton
                icon={FilePlus}
                label="노트 추가"
                onClick={() => treeProps.onCreateNote([])}
              />
              <ExplorerActionButton
                icon={FolderPlus}
                label="폴더 추가"
                onClick={() => treeProps.onCreateFolder([])}
              />
              <ExplorerActionButton
                ref={searchButtonRef}
                icon={Search}
                label={searchOpen ? "검색 닫기" : "노트 검색"}
                expanded={searchOpen}
                controls={searchId}
                onClick={() => (searchOpen ? closeSearch() : openSearch())}
              />
            </div>
          )}
          {searchOpen && (
            <ExplorerSearchInput
              id={searchId}
              inputRef={searchInputRef}
              query={query}
              onQueryChange={setQuery}
              onClose={() => closeSearch({ restoreFocus: true })}
            />
          )}
          {status === "pending" ? (
            <div aria-hidden className="space-y-2 px-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-5/6" />
              <Skeleton className="h-8 w-2/3" />
            </div>
          ) : status === "error" ? (
            <div role="alert" className="space-y-3 px-2 py-2">
              <p className="text-small text-foreground-muted">
                노트 목록을 불러오지 못했어요.
              </p>
              <Button variant="secondary" size="sm" onClick={onRetry}>
                다시 시도
              </Button>
            </div>
          ) : searching ? (
            <NoteSearchResults
              query={query}
              notes={treeProps.notes}
              folderPathById={folderPathById}
              selectedId={treeProps.selectedId}
              onSelect={treeProps.onSelect}
              onRenameNote={treeProps.onRenameNote}
              onToggleBasket={treeProps.onToggleBasket}
              onRequestDelete={requestDelete}
            />
          ) : tree.length ? (
            <NoteList
              items={tree}
              path={[]}
              onRequestDelete={requestDelete}
              isEntrySelected={selection.isSelected}
              onEntryClick={selection.handleItemClick}
              selectionCount={selection.selected.size}
              onRequestSelectionDelete={requestSelectionDelete}
              selectionDrag={selectionDrag}
              selectionDragging={activeDrag?.kind === "selection"}
              {...treeProps}
            />
          ) : (
            <p className="px-2 py-2 text-small text-foreground-muted">
              아직 노트가 없어요.
            </p>
          )}
        </RootDropZone>
        {/* 원래 자리로 돌아가는 기본 애니메이션은 카드와 항목 모양이 달라 어색하므로 끈다. */}
        <DragOverlay dropAnimation={null}>
          {(source) => (
            <DragPreview
              data={source.data as DragData}
              notes={treeProps.notes}
            />
          )}
        </DragOverlay>
      </DragDropProvider>
      <ExplorerResizeHandle width={width} handleProps={handleProps} />
      <DeleteDialog
        tree={tree}
        notes={treeProps.notes}
        target={deleteTarget?.target ?? null}
        onCancel={cancelDelete}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
