"use client";

import { PointerSensor, useDraggable, useDroppable } from "@dnd-kit/react";
import { ChevronRight, Folder } from "lucide-react";
import { useEffect, useState } from "react";
import { useContextMenu } from "../../../_hooks/use-context-menu";
import { useDropHighlight } from "../../_hooks/use-drop-highlight";
import {
  canAcceptFolderDrop,
  type DragData,
  type DropTargetData,
} from "../../_lib/drag-drop";
import { folderKey } from "../../_lib/entry-selection";
import { hasChildFolder } from "../../_lib/move-entry";
import {
  type FolderEntry,
  type NoteEntry,
  sortEntries,
} from "../../_lib/note-tree";
import { EntryContextMenu } from "../entry-context-menu";
import { RenameInput } from "../rename-input";
import {
  AUTO_EXPAND_DELAY,
  DRAG_TYPES,
  DROP_HIGHLIGHT,
  FOLDER_DRAG_TYPE,
  folderCollisionPriority,
  SELECTED,
  SelectedLabel,
} from "./constants";
import { NoteItem } from "./note-item";
import type { NoteTreeProps } from "./types";

// FolderItem 과 NoteList 는 서로를 재귀로 그리므로 순환 import 를 피하려고 한 파일에 둔다.

export function NoteList({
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
    // 드래그 종류는 source.type 이 아니라 data.kind 로 판단한다.
    // (useDraggable 은 type 을 처음 만들 때만 쓰고 바뀌어도 반영하지 않지만 data 는 매번 반영한다)
    accept: (source) =>
      DRAG_TYPES.includes(String(source.type)) &&
      canAcceptFolderDrop(source.data as DragData, folderPath),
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
