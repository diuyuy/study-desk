"use client";

import { ChevronRight, Folder } from "lucide-react";
import { useEffect } from "react";
import { folderKey } from "../../../_lib/entry-selection";
import { hasChildFolder } from "../../../_lib/move-entry";
import {
  type FolderEntry,
  type NoteEntry,
  sortEntries,
} from "../../../_lib/note-tree";
import { EntryContextMenu } from "../entry-actions/entry-context-menu";
import { RenameInput } from "../entry-actions/rename-input";
import { DROP_HIGHLIGHT, FOLDER_DRAG_TYPE } from "../dnd/constants";
import { SelectedLabel } from "./selected";
import { NoteItem } from "./note-item";
import { useNoteTree } from "../note-tree-context";
import { useFolderDrop } from "../dnd/use-folder-drop";
import { entryStateClass, useTreeEntry } from "./use-tree-entry";

// FolderItem 과 NoteList 는 서로를 재귀로 그리므로 순환 import 를 피하려고 한 파일에 둔다.

export function NoteList({
  items,
  path,
}: {
  items: NoteEntry[];
  path: string[];
}) {
  const { notes } = useNoteTree();
  return (
    <ul className="space-y-1">
      {sortEntries(items, notes).map((item) =>
        "folder" in item ? (
          <FolderItem
            key={JSON.stringify([...path, item.folder])}
            item={item}
            path={path}
            siblings={items}
          />
        ) : (
          <NoteItem key={item.noteId} noteId={item.noteId} path={path} />
        ),
      )}
    </ul>
  );
}

const folderIcon = (
  <Folder aria-hidden className="size-4 shrink-0 text-interactive" />
);

function FolderItem({
  item,
  path,
  siblings,
}: {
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
    renameRequest,
    onRenameRequestHandled,
  } = useNoteTree();
  const folderPath = [...path, item.folder];
  const key = JSON.stringify(folderPath);
  const open = expansion.get(key) ?? false;
  const {
    selected,
    dimmed,
    menuOpen,
    attachButton,
    handleSelectionClick,
    openMenu,
    renaming,
    finishRename,
    cancelRename,
    requestDelete,
    menuProps,
  } = useTreeEntry({
    entryKey: folderKey(item.id),
    dragId: `folder-drag:${key}`,
    dragType: FOLDER_DRAG_TYPE,
    dragData: { kind: "folder", folderPath, parentPath: path },
    // 새로 만든 폴더는 이름 변경 입력창을 띄운 채로 나타난다.
    initialRenaming: renameRequest === key,
  });
  const { ref: dropRef, highlighted } = useFolderDrop({
    folderPath,
    children: item.children,
    open,
  });

  // 요청을 비워 두지 않으면 상위 폴더를 접었다 펼 때 다시 입력창이 뜬다.
  useEffect(() => {
    if (renameRequest === key) onRenameRequestHandled();
  }, [renameRequest, key, onRenameRequestHandled]);

  return (
    <li
      ref={dropRef}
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
              {folderIcon}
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
            finishRename();
            onRenameFolder(folderPath, name);
          }}
          onCancel={cancelRename}
        />
      ) : (
        <button
          ref={attachButton}
          type="button"
          aria-expanded={open}
          onClick={(event) => {
            if (!handleSelectionClick(event)) onToggle(key, !open);
          }}
          onContextMenu={openMenu}
          className={`flex w-full items-center gap-2 rounded-control px-2 py-2 text-left text-small font-medium ${entryStateClass({ highlighted, selected, menuOpen, dimmed })}`}
        >
          <ChevronRight
            aria-hidden
            className={`size-3.5 shrink-0 text-foreground-muted ${open ? "rotate-90" : ""}`}
          />
          {folderIcon}
          <span className="truncate" title={item.folder}>
            {item.folder}
          </span>
          {selected && <SelectedLabel />}
        </button>
      )}
      <EntryContextMenu
        label={`${item.folder} 폴더 메뉴`}
        {...menuProps}
        onCreateNote={() => onCreateNote(folderPath)}
        onCreateFolder={() => onCreateFolder(folderPath)}
        onDelete={() => requestDelete({ kind: "folder", folderPath })}
      />
      {open && (
        <div className="ms-2 border-s border-border ps-1">
          {item.children.length ? (
            <NoteList items={item.children} path={folderPath} />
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
