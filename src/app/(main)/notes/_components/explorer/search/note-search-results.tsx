"use client";

import { FileText } from "lucide-react";
import { useMemo, useState } from "react";
import type { NoteSummaryDto } from "@/shared/schemas/notes";
import { useContextMenu } from "../../../../_hooks/use-context-menu";
import { type NoteSearchResult, searchNotes } from "../../../_lib/note-search";
import type { DeleteTarget } from "../types";
import { EntryContextMenu } from "../entry-actions/entry-context-menu";
import type { NoteSelection } from "../types";
import { RenameInput } from "../entry-actions/rename-input";

type ResultActions = {
  selectedId: string;
  onSelect: (selection: NoteSelection, button: HTMLButtonElement) => void;
  onRenameNote: (noteId: string, title: string) => void;
  onToggleBasket: (noteId: string, inBasket: boolean) => void;
  onRequestDelete: (
    target: DeleteTarget,
    button: HTMLButtonElement | null,
  ) => void;
};

/** 제목 검색 결과. 트리와 달리 평평한 목록이며 끌어서 옮길 수 없다. */
export function NoteSearchResults({
  query,
  notes,
  folderPathById,
  ...actions
}: ResultActions & {
  query: string;
  notes: Readonly<Record<string, NoteSummaryDto>>;
  folderPathById: ReadonlyMap<string, string[]>;
}) {
  const results = useMemo(
    () => searchNotes(notes, folderPathById, query),
    [notes, folderPathById, query],
  );

  return (
    <>
      <p role="status" className="sr-only">
        {results.length
          ? `검색 결과 ${results.length}개`
          : "검색 결과가 없어요"}
      </p>
      {results.length ? (
        <ul className="space-y-1">
          {results.map((result) => (
            <SearchResultItem
              key={result.note.id}
              result={result}
              {...actions}
            />
          ))}
        </ul>
      ) : (
        <p className="px-2 py-2 text-small break-all text-foreground-muted">
          ‘{query.trim()}’ 와 일치하는 노트가 없어요.
        </p>
      )}
    </>
  );
}

function SearchResultItem({
  result,
  selectedId,
  onSelect,
  onRenameNote,
  onToggleBasket,
  onRequestDelete,
}: ResultActions & { result: NoteSearchResult }) {
  const { buttonRef, menuAt, openMenu, handleOpenChange, focusButton } =
    useContextMenu();
  const [renaming, setRenaming] = useState(false);
  const { note, title, path } = result;
  const active = selectedId === note.id;
  const icon = (
    <FileText aria-hidden className="size-4 shrink-0 text-foreground-muted" />
  );
  const location = path.length ? path.join(" / ") : "최상위";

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
          ref={buttonRef}
          type="button"
          aria-current={active ? "page" : undefined}
          onClick={(event) =>
            onSelect({ noteId: note.id, path }, event.currentTarget)
          }
          onContextMenu={openMenu}
          className={`flex w-full items-start gap-2 rounded-control px-2 py-2 text-left text-small ${active ? "bg-interactive-wash font-semibold" : menuAt ? "bg-surface-sunken" : "hover:bg-surface-sunken"}`}
        >
          <span className="mt-0.5">{icon}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate" title={title}>
              <HighlightedTitle result={result} />
            </span>
            <span
              className="block truncate text-caption font-normal text-foreground-muted"
              title={location}
            >
              {location}
            </span>
          </span>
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
      />
    </li>
  );
}

function HighlightedTitle({
  result: { title, matchStart, matchLength },
}: {
  result: NoteSearchResult;
}) {
  if (matchStart < 0) return title;
  const end = matchStart + matchLength;
  return (
    <>
      {title.slice(0, matchStart)}
      <mark className="rounded-sm bg-interactive-wash text-interactive">
        {title.slice(matchStart, end)}
      </mark>
      {title.slice(end)}
    </>
  );
}
