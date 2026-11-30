"use client";

import { PointerSensor, useDraggable } from "@dnd-kit/react";
import { FileText } from "lucide-react";
import { useState } from "react";
import { useContextMenu } from "../../../_hooks/use-context-menu";
import type { DragData } from "../../_lib/drag-drop";
import { noteKey } from "../../_lib/entry-selection";
import { displayTitle } from "../../_lib/note-tree";
import { EntryContextMenu } from "../entry-context-menu";
import { RenameInput } from "../rename-input";
import { NOTE_DRAG_TYPE, SELECTED, SelectedLabel } from "./constants";
import { useNoteTree } from "./note-tree-context";

export function NoteItem({ noteId, path }: { noteId: string; path: string[] }) {
  const {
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
  } = useNoteTree();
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
