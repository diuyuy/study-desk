"use client";

import { FileText } from "lucide-react";
import { noteKey } from "../../../_lib/entry-selection";
import { displayTitle } from "../../../_lib/note-tree";
import { EntryContextMenu } from "../entry-actions/entry-context-menu";
import { RenameInput } from "../entry-actions/rename-input";
import { NOTE_DRAG_TYPE } from "../dnd/constants";
import { SelectedLabel } from "./selected";
import { useNoteTree } from "../note-tree-context";
import { entryStateClass, useTreeEntry } from "./use-tree-entry";

const noteIcon = (
  <FileText aria-hidden className="size-4 shrink-0 text-foreground-muted" />
);

export function NoteItem({ noteId, path }: { noteId: string; path: string[] }) {
  const { notes, selectedId, onSelect, onRenameNote, onToggleBasket } =
    useNoteTree();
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
    entryKey: noteKey(noteId),
    dragId: `note:${noteId}`,
    dragType: NOTE_DRAG_TYPE,
    dragData: { kind: "note", noteId, parentPath: path },
  });

  const note = notes[noteId];
  if (!note) return null;
  const active = selectedId === note.id;
  const title = displayTitle(note);
  return (
    <li>
      {renaming ? (
        <RenameInput
          leading={noteIcon}
          label="노트 제목"
          initialValue={note.title}
          onSubmit={(value) => {
            finishRename();
            onRenameNote(note.id, value);
          }}
          onCancel={cancelRename}
        />
      ) : (
        <button
          ref={attachButton}
          type="button"
          aria-current={active ? "page" : undefined}
          onClick={(event) => {
            if (handleSelectionClick(event)) return;
            onSelect({ noteId: note.id, path }, event.currentTarget);
          }}
          onContextMenu={openMenu}
          className={`flex w-full items-center gap-2 rounded-control px-2 py-2.5 text-left text-small ${active ? "font-semibold" : ""} ${entryStateClass({ selected, active, menuOpen, dimmed })}`}
        >
          {noteIcon}
          <span className="truncate" title={title}>
            {title}
          </span>
          {selected && <SelectedLabel />}
        </button>
      )}
      <EntryContextMenu
        label={`${title} 노트 메뉴`}
        {...menuProps}
        basket={{
          inBasket: note.inBasket,
          onToggle: () => onToggleBasket(note.id, !note.inBasket),
        }}
        onDelete={() => requestDelete({ kind: "note", noteId: note.id })}
      />
    </li>
  );
}
