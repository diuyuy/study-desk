"use client";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Modal,
} from "@/components/ui";
import {
  DragDropProvider,
  PointerSensor,
  useDraggable,
  useDragOperation,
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
  PencilLine,
  Trash2,
} from "lucide-react";
import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  collectContents,
  folderAt,
  hasChildFolder,
  isPathPrefix,
  samePath,
} from "../_lib/move-entry";
import { useResizableWidth } from "../_lib/use-resizable-width";
import type { NoteEntry, StudyNote } from "../mock-notes";
import { ExplorerResizeHandle } from "./explorer-resize-handle";

export type NoteSelection = { noteId: string; path: string[] };

type NoteTreeProps = {
  expansion: ReadonlyMap<string, boolean>;
  onToggle: (key: string, open: boolean) => void;
  notes: Readonly<Record<string, StudyNote>>;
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
  /** 삭제 확인 창을 띄운다. button 은 취소했을 때 포커스를 되돌릴 항목 버튼이다. */
  onRequestDelete: (
    target: DeleteTarget,
    button: HTMLButtonElement | null,
  ) => void;
};

export type DeleteTarget =
  | { kind: "folder"; folderPath: string[] }
  | { kind: "note"; noteId: string };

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

/** 우클릭 메뉴를 띄울 화면 좌표를 관리한다. 메뉴가 닫히면 포커스를 항목 버튼으로 되돌린다. */
function useContextMenu() {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  /** null 이면 닫힘 */
  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);

  function openMenu(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    // Shift+F10·메뉴 키처럼 키보드로 연 경우에는 좌표가 없으므로 항목 버튼 아래에 띄운다.
    if (event.clientX === 0 && event.clientY === 0) {
      const rect = event.currentTarget.getBoundingClientRect();
      setMenuAt({ x: rect.left + 8, y: rect.bottom });
    } else {
      setMenuAt({ x: event.clientX, y: event.clientY });
    }
  }

  function handleOpenChange(next: boolean) {
    if (next) return;
    setMenuAt(null);
    // 메뉴의 기준점은 포커스를 받을 수 없으므로, 포커스가 갈 곳을 잃었으면 항목 버튼으로 되돌린다.
    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (!active || active === document.body) buttonRef.current?.focus();
    });
  }

  /** 이름 변경을 취소했을 때 등, 다시 그려진 항목 버튼으로 포커스를 옮긴다. */
  function focusButton() {
    requestAnimationFrame(() => buttonRef.current?.focus());
  }

  return { buttonRef, menuAt, openMenu, handleOpenChange, focusButton };
}

/** 폴더·노트 우클릭 메뉴: (폴더만) 노트 추가·폴더 추가, 이름 변경, 삭제 */
function EntryContextMenu({
  label,
  menuAt,
  onOpenChange,
  onCreateNote,
  onCreateFolder,
  onRename,
  onDelete,
}: {
  label: string;
  menuAt: { x: number; y: number } | null;
  onOpenChange: (open: boolean) => void;
  /** 있으면 맨 위에 "노트 추가" 항목을 둔다. */
  onCreateNote?: () => void;
  /** 있으면 맨 위에 "폴더 추가" 항목을 둔다. */
  onCreateFolder?: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu open={menuAt !== null} onOpenChange={onOpenChange}>
      {/* 우클릭한 위치에 메뉴를 띄우기 위한 보이지 않는 기준점 */}
      <DropdownMenuTrigger asChild>
        <span
          aria-hidden
          className="pointer-events-none fixed size-0"
          style={menuAt ? { left: menuAt.x, top: menuAt.y } : undefined}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        sideOffset={0}
        aria-labelledby={undefined}
        aria-label={label}
      >
        {onCreateNote && (
          <DropdownMenuItem onSelect={onCreateNote}>
            <FilePlus aria-hidden />
            노트 추가
          </DropdownMenuItem>
        )}
        {onCreateFolder && (
          <DropdownMenuItem onSelect={onCreateFolder}>
            <FolderPlus aria-hidden />
            폴더 추가
          </DropdownMenuItem>
        )}
        {(onCreateNote || onCreateFolder) && <DropdownMenuSeparator />}
        <DropdownMenuItem onSelect={onRename}>
          <PencilLine aria-hidden />
          이름 변경
        </DropdownMenuItem>
        <DropdownMenuItem variant="danger" onSelect={onDelete}>
          <Trash2 aria-hidden />
          삭제
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * 이름을 그 자리에서 고치는 입력창. Enter 로 확정, Esc 로 취소, 포커스를 잃으면 확정한다.
 * 비워 두거나 바꾸지 않았거나 validate 가 오류를 돌려주면 확정하지 않는다.
 */
function RenameInput({
  leading,
  label,
  initialValue,
  validate,
  onSubmit,
  onCancel,
}: {
  /** 입력창 앞에 둘 아이콘. 원래 항목과 줄을 맞춘다. */
  leading: ReactNode;
  label: string;
  initialValue: string;
  validate?: (value: string) => string | null;
  onSubmit: (value: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const trimmed = value.trim();
  const changed = trimmed !== initialValue.trim();
  const error = changed && trimmed ? (validate?.(trimmed) ?? null) : null;

  // 메뉴가 닫히면서 포커스가 정리된 뒤에 입력창으로 옮긴다.
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  function commit() {
    if (!trimmed || !changed || error) onCancel();
    else onSubmit(trimmed);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (!error) commit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
    }
  }

  return (
    <div className="px-2 py-1">
      <div className="flex items-center gap-2">
        {leading}
        <input
          ref={inputRef}
          value={value}
          aria-label={label}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commit}
          className={`min-w-0 flex-1 rounded-control border bg-surface px-1.5 py-1 text-small outline-none focus-visible:ring-3 ${error ? "border-danger focus-visible:ring-danger-wash" : "border-interactive focus-visible:ring-interactive-wash"}`}
        />
      </div>
      {error && (
        <p id={errorId} className="mt-1 text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function FolderItem({
  item,
  path,
  siblings,
  ...treeProps
}: NoteTreeProps & {
  item: Extract<NoteEntry, { folder: string }>;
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
          onClick={() => onToggle(key, !open)}
          onContextMenu={openMenu}
          className={`flex w-full items-center gap-2 rounded-control px-2 py-2 text-left text-small font-medium ${highlighted ? "bg-interactive-wash" : menuAt ? "bg-surface-sunken" : "hover:bg-surface-sunken"} ${isDragging ? "bg-surface opacity-80 shadow-lg" : ""}`}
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
      />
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
  onRenameNote,
  onRequestDelete,
}: NoteTreeProps & { noteId: string; path: string[] }) {
  const { buttonRef, menuAt, openMenu, handleOpenChange, focusButton } =
    useContextMenu();
  const [renaming, setRenaming] = useState(false);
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
          onClick={(event) =>
            onSelect({ noteId: note.id, path }, event.currentTarget)
          }
          onContextMenu={openMenu}
          className={`flex w-full items-center gap-2 rounded-control px-2 py-2.5 text-left text-small ${active ? "bg-interactive-wash font-semibold" : menuAt ? "bg-surface-sunken" : "hover:bg-surface-sunken"} ${isDragging ? "bg-surface opacity-80 shadow-lg" : ""}`}
        >
          {icon}
          <span className="truncate" title={title}>
            {title}
          </span>
        </button>
      )}
      <EntryContextMenu
        label={`${title} 노트 메뉴`}
        menuAt={menuAt}
        onOpenChange={handleOpenChange}
        onRename={() => setRenaming(true)}
        onDelete={() =>
          onRequestDelete({ kind: "note", noteId: note.id }, buttonRef.current)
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
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-8 shrink-0 place-items-center rounded-control text-foreground-muted transition-colors hover:bg-surface-sunken hover:text-foreground"
    >
      <Icon aria-hidden className="size-4" />
    </button>
  );
}

/** 삭제 확인 창. 폴더라면 하위 폴더·노트도 함께 지워진다는 것을 알려 준다. */
function DeleteDialog({
  tree,
  notes,
  target,
  onCancel,
  onConfirm,
}: {
  tree: NoteEntry[];
  notes: Readonly<Record<string, StudyNote>>;
  target: DeleteTarget | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const content = (() => {
    if (target?.kind === "note") {
      const note = notes[target.noteId];
      return (
        note && {
          title: "노트를 삭제할까요?",
          description: `'${displayTitle(note)}' 노트가 삭제돼요. 삭제한 뒤에는 되돌릴 수 없어요.`,
        }
      );
    }
    const folder = target && folderAt(tree, target.folderPath);
    if (!folder) return undefined;
    const { noteIds, folderCount } = collectContents(folder.children);
    const contents = [
      noteIds.length > 0 && `노트 ${noteIds.length}개`,
      folderCount > 0 && `폴더 ${folderCount}개`,
    ].filter(Boolean);
    return {
      title: "폴더를 삭제할까요?",
      description: `'${folder.folder}' 폴더${contents.length ? `와 그 안의 ${contents.join(", ")}가` : "가"} 함께 삭제돼요. 삭제한 뒤에는 되돌릴 수 없어요.`,
    };
  })();

  return (
    <Modal
      open={!!content}
      onClose={onCancel}
      size="sm"
      title={content?.title}
      description={content?.description}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>
            취소
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            삭제
          </Button>
        </>
      }
    />
  );
}

export function NoteExplorer({
  reading,
  tree,
  onMove,
  onDelete,
  ...treeProps
}: Omit<NoteTreeProps, "onRequestDelete"> & {
  reading: boolean;
  tree: NoteEntry[];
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
          <h1 className="mb-3 flex items-center gap-2 px-2 font-display text-h3 font-semibold">
            <NotebookPen aria-hidden className="size-5 text-interactive" />
            노트
          </h1>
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
          </div>
          <NoteList
            items={tree}
            path={[]}
            onRequestDelete={(target, button) =>
              setDeleteTarget({ target, button })
            }
            {...treeProps}
          />
        </RootDropZone>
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
