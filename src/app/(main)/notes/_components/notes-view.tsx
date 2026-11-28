"use client";

import { useRef, useState } from "react";
import {
  addFolder,
  addNote,
  collectContents,
  folderAt,
  hasChildFolder,
  isPathPrefix,
  moveFolder,
  movedFolderPath,
  moveNote,
  rebasePath,
  removeFolder,
  removeNote,
  renameFolder,
} from "../_lib/move-entry";
import {
  entries,
  initialNotes,
  type NoteEntry,
  type StudyNote,
} from "../mock-notes";
import { NoteDetail, type NotePatch } from "./note-detail";
import {
  type DeleteTarget,
  type MoveRequest,
  NoteExplorer,
  type NoteSelection,
} from "./note-explorer";

export function NotesView() {
  // TODO(API): 서버 데이터로 교체하고 저장은 react-query mutation 으로 바꾼다.
  const [notes, setNotes] = useState<Record<string, StudyNote>>(initialNotes);
  const [tree, setTree] = useState<NoteEntry[]>(entries);
  const [{ noteId, path }, select] = useState<NoteSelection>({
    noteId: "derivative",
    path: ["수학", "미적분"],
  });
  const [expansion, setExpansion] = useState(() => new Map<string, boolean>());
  const [reading, setReading] = useState(false);
  /** 바로 이름 변경 입력창을 띄울 새 폴더의 경로 키. 입력창이 뜨면 비운다. */
  const [renameRequest, setRenameRequest] = useState<string | null>(null);
  /** 방금 만든 노트의 id. 상세 화면이 편집 모드로 열리고 제목 입력란에 포커스한다. */
  const [newNoteId, setNewNoteId] = useState<string | null>(null);
  const lastButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const note = notes[noteId];

  function toggleFolder(key: string, open: boolean) {
    setExpansion((previous) => new Map(previous).set(key, open));
  }

  function handleSelect(selection: NoteSelection, button: HTMLButtonElement) {
    lastButton.current = button;
    // 탐색기에서 고른 노트는 새 노트로 취급하지 않는다. (다시 열 때 편집 모드로 열리지 않게)
    setNewNoteId(null);
    select(selection);
    setReading(true);
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
  }

  function handleBack() {
    setReading(false);
    requestAnimationFrame(() =>
      lastButton.current?.focus({ preventScroll: true }),
    );
  }

  function handleMove(request: MoveRequest) {
    const { target } = request;
    if (request.kind === "note") {
      setTree((previous) => moveNote(previous, request.noteId, target));
      // 열려 있는 노트를 옮겼다면 상세 화면의 경로(breadcrumb)도 새 위치로 맞춘다.
      if (request.noteId === noteId) select({ noteId, path: target });
      expandPath(target);
      return;
    }

    const { folderPath } = request;
    const nextPath = movedFolderPath(folderPath, target);
    setTree((previous) => moveFolder(previous, folderPath, target));
    // 열린 노트가 옮긴 폴더 안에 있으면 breadcrumb 경로를 새 위치 기준으로 바꾼다.
    select((previous) => ({
      ...previous,
      path: rebasePath(previous.path, folderPath, nextPath),
    }));
    rebaseExpansion(folderPath, nextPath);
    expandPath(target);
  }

  /** 펼침 상태는 폴더 경로를 키로 저장하므로 경로가 바뀐 폴더와 그 하위 폴더의 키를 새 경로로 옮긴다. */
  function rebaseExpansion(from: string[], to: string[]) {
    setExpansion((previous) => {
      const next = new Map<string, boolean>();
      previous.forEach((open, key) => {
        const path = JSON.parse(key) as string[];
        next.set(JSON.stringify(rebasePath(path, from, to)), open);
      });
      return next;
    });
  }

  function handleRenameFolder(folderPath: string[], name: string) {
    const nextPath = [...folderPath.slice(0, -1), name];
    setTree((previous) => renameFolder(previous, folderPath, name));
    select((previous) => ({
      ...previous,
      path: rebasePath(previous.path, folderPath, nextPath),
    }));
    rebaseExpansion(folderPath, nextPath);
  }

  /** 노트를 지우거나, 폴더를 하위 폴더·노트째로 지운다. */
  function handleDelete(target: DeleteTarget) {
    if (target.kind === "note") {
      setTree((previous) => removeNote(previous, target.noteId));
      removeNotes(new Set([target.noteId]));
      return;
    }

    const { folderPath } = target;
    const folder = folderAt(tree, folderPath);
    if (!folder) return;
    setTree((previous) => removeFolder(previous, folderPath));
    removeNotes(new Set(collectContents(folder.children).noteIds));
    setExpansion((previous) => {
      const next = new Map(previous);
      next.forEach((_, key) => {
        if (isPathPrefix(folderPath, JSON.parse(key) as string[])) {
          next.delete(key);
        }
      });
      return next;
    });
  }

  function removeNotes(removed: ReadonlySet<string>) {
    setNotes((previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(([id]) => !removed.has(id)),
      ),
    );
    // 열려 있던 노트가 지워졌으면 선택을 비우고 목록으로 돌아간다.
    if (removed.has(noteId)) {
      select({ noteId: "", path: [] });
      setReading(false);
    }
  }

  /** 옮긴 항목이 보이도록 대상 폴더와 그 상위 폴더를 모두 펼친다. */
  function expandPath(target: string[]) {
    setExpansion((previous) => {
      const next = new Map(previous);
      target.forEach((_, index) =>
        next.set(JSON.stringify(target.slice(0, index + 1)), true),
      );
      return next;
    });
  }

  /** `target` 폴더(빈 배열이면 루트)에 빈 노트를 만들고 바로 연다. */
  function handleCreateNote(target: string[]) {
    // TODO(API): 서버에서 발급한 id 로 교체한다.
    const id = crypto.randomUUID();
    setNotes((previous) => ({
      ...previous,
      [id]: {
        id,
        title: "",
        content: { type: "doc", content: [{ type: "paragraph" }] },
        updatedAt: new Date().toISOString(),
        inBasket: false,
      },
    }));
    setTree((previous) => addNote(previous, id, target));
    select({ noteId: id, path: target });
    setNewNoteId(id);
    // 새 노트가 탐색기에서 보이도록 대상 폴더를 펼친다.
    expandPath(target);
    setReading(true);
  }

  /** `target` 폴더(빈 배열이면 루트)에 빈 폴더를 만든다. 폴더는 이름 경로로 구분하므로 겹치지 않는 이름을 붙인다. */
  function handleCreateFolder(target: string[]) {
    const siblings = target.length ? folderAt(tree, target)?.children : tree;
    if (!siblings) return;
    const name = uniqueFolderName(siblings);
    setTree((previous) => addFolder(previous, target, () => name));
    // 새 폴더가 탐색기에서 보이도록 대상 폴더를 펼치고, 바로 이름을 고칠 수 있게 한다.
    expandPath(target);
    setRenameRequest(JSON.stringify([...target, name]));
  }

  function saveNote(id: string, patch: Partial<NotePatch>) {
    setNotes((previous) => ({
      ...previous,
      [id]: { ...previous[id], ...patch, updatedAt: new Date().toISOString() },
    }));
  }

  /** 복습 바구니 담기/빼기. 내용 수정이 아니므로 updatedAt 은 그대로 둔다. */
  function setInBasket(id: string, inBasket: boolean) {
    // TODO(API): react-query mutation(낙관적 업데이트)으로 교체한다.
    setNotes((previous) => ({
      ...previous,
      [id]: { ...previous[id], inBasket },
    }));
  }

  return (
    <div className="flex h-full min-h-0">
      <NoteExplorer
        reading={reading}
        tree={tree}
        onMove={handleMove}
        onCreateNote={handleCreateNote}
        onCreateFolder={handleCreateFolder}
        onRenameFolder={handleRenameFolder}
        onRenameNote={(id, title) => saveNote(id, { title })}
        onToggleBasket={setInBasket}
        onDelete={handleDelete}
        renameRequest={renameRequest}
        onRenameRequestHandled={() => setRenameRequest(null)}
        notes={notes}
        selectedId={noteId}
        expansion={expansion}
        onToggle={toggleFolder}
        onSelect={handleSelect}
      />
      {note ? (
        <NoteDetail
          key={note.id}
          note={note}
          path={path}
          reading={reading}
          titleRef={title}
          isNew={note.id === newNoteId}
          onBack={handleBack}
          onSave={saveNote}
          onToggleBasket={setInBasket}
        />
      ) : (
        <section className="hidden h-full min-w-0 flex-1 place-items-center bg-surface md:grid">
          <p className="text-small text-foreground-muted">
            노트를 선택하거나 새로 만들어 보세요.
          </p>
        </section>
      )}
    </div>
  );
}

const NEW_FOLDER_NAME = "새 폴더";

/** "새 폴더", "새 폴더 2", "새 폴더 3" … 중 `siblings` 에 아직 없는 첫 이름 */
function uniqueFolderName(siblings: NoteEntry[]) {
  let name = NEW_FOLDER_NAME;
  for (let n = 2; hasChildFolder(siblings, name); n++) {
    name = `${NEW_FOLDER_NAME} ${n}`;
  }
  return name;
}
