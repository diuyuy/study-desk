"use client";

import { useMemo, useRef } from "react";
import { useNoteActions } from "../_hooks/actions/use-note-actions";
import { useNoteQuery } from "../_hooks/queries/use-note-query";
import { useNoteTreeQuery } from "../_hooks/queries/use-note-tree-query";
import { useFolderExpansion } from "../_hooks/view/use-folder-expansion";
import { useOpenNote } from "../_hooks/view/use-open-note";
import { buildNoteTree } from "../_lib/note-tree";
import { NoteDetailPane } from "./detail/note-detail-pane";
import { NotesEmptyState } from "./detail/notes-empty-state";
import { NoteExplorer, type NoteSelection } from "./explorer/note-explorer";

const EMPTY_TREE = { folders: [], notes: [] };

export function NotesView() {
  const treeQuery = useNoteTreeQuery();
  const tree = useMemo(
    () => buildNoteTree(treeQuery.data ?? EMPTY_TREE),
    [treeQuery.data],
  );
  const openNote = useOpenNote();
  const { noteId, reading, navigateToNote } = openNote;
  const expansion = useFolderExpansion();
  const actions = useNoteActions({ tree, expansion, openNote });

  // 목록에 없는 노트(삭제됐거나 잘못된 링크)는 요청하지 않는다.
  const summary = noteId ? tree.notes[noteId] : undefined;
  const missing = noteId !== null && treeQuery.status === "success" && !summary;
  const noteQuery = useNoteQuery(missing ? null : noteId);

  // 노트의 위치(breadcrumb)는 트리에서 계산하므로 이동·이름 변경 시 따로 맞출 필요가 없다.
  const path = summary?.folderId
    ? (tree.folderPathById.get(summary.folderId) ?? [])
    : [];
  const treeReady = treeQuery.status === "success";

  // 탐색기 ↔ 상세 화면을 오갈 때 포커스를 넘겨준다.
  const lastButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  function handleSelect(selection: NoteSelection, button: HTMLButtonElement) {
    lastButton.current = button;
    // 탐색기에서 고른 노트는 새 노트로 취급하지 않는다. (다시 열 때 편집 모드로 열리지 않게)
    actions.clearNewNoteId();

    if (selection.noteId !== noteId) navigateToNote(selection.noteId);

    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
  }

  function handleBack() {
    navigateToNote(null);
    requestAnimationFrame(() =>
      lastButton.current?.focus({ preventScroll: true }),
    );
  }

  return (
    <div className="flex h-full min-h-0">
      <NoteExplorer
        reading={reading}
        tree={tree.entries}
        folderPathById={tree.folderPathById}
        status={treeQuery.status}
        onRetry={() => void treeQuery.refetch()}
        onMove={actions.move}
        onCreateNote={actions.createNoteIn}
        onCreateFolder={actions.createFolderIn}
        onRenameFolder={actions.renameFolder}
        onRenameNote={actions.renameNote}
        onToggleBasket={actions.setInBasket}
        onDelete={actions.remove}
        renameRequest={actions.renameRequest}
        onRenameRequestHandled={actions.clearRenameRequest}
        notes={tree.notes}
        selectedId={noteId ?? ""}
        expansion={expansion.expansion}
        onToggle={expansion.toggle}
        onSelect={handleSelect}
      />
      <NoteDetailPane
        noteId={noteId}
        missing={missing}
        status={noteQuery.status}
        note={noteQuery.data}
        emptyState={
          <NotesEmptyState
            createNoteDisabled={!treeReady || actions.isCreatingNote}
            createFolderDisabled={!treeReady || actions.isCreatingFolder}
            onCreateNote={() => actions.createNoteIn([])}
            onCreateFolder={() => actions.createFolderIn([])}
          />
        }
        onRetry={() => void noteQuery.refetch()}
        onClose={() => navigateToNote(null, { replace: true })}
        path={path}
        reading={reading}
        titleRef={title}
        isNew={noteQuery.data?.id === actions.newNoteId}
        onBack={handleBack}
        onSave={actions.saveNote}
        onToggleBasket={actions.setInBasket}
      />
    </div>
  );
}
