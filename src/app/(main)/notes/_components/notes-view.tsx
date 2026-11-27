"use client";

import { useRef, useState } from "react";
import {
  moveFolder,
  movedFolderPath,
  moveNote,
  rebasePath,
} from "../_lib/move-entry";
import {
  entries,
  initialNotes,
  type NoteEntry,
  type StudyNote,
} from "../mock-notes";
import { NoteDetail, type NotePatch } from "./note-detail";
import {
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
  const lastButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const note = notes[noteId];

  function toggleFolder(key: string, open: boolean) {
    setExpansion((previous) => new Map(previous).set(key, open));
  }

  function handleSelect(selection: NoteSelection, button: HTMLButtonElement) {
    lastButton.current = button;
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
    // 펼침 상태는 폴더 경로를 키로 저장하므로 옮긴 폴더와 그 하위 폴더의 키를 새 경로로 옮긴다.
    setExpansion((previous) => {
      const next = new Map<string, boolean>();
      previous.forEach((open, key) => {
        const path = JSON.parse(key) as string[];
        next.set(JSON.stringify(rebasePath(path, folderPath, nextPath)), open);
      });
      return next;
    });
    expandPath(target);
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

  function saveNote(id: string, patch: Partial<NotePatch>) {
    setNotes((previous) => ({
      ...previous,
      [id]: { ...previous[id], ...patch, updatedAt: new Date().toISOString() },
    }));
  }

  return (
    <div className="flex h-full min-h-0">
      <NoteExplorer
        reading={reading}
        tree={tree}
        onMove={handleMove}
        notes={notes}
        selectedId={noteId}
        expansion={expansion}
        onToggle={toggleFolder}
        onSelect={handleSelect}
      />
      <NoteDetail
        key={note.id}
        note={note}
        path={path}
        reading={reading}
        titleRef={title}
        onBack={handleBack}
        onSave={saveNote}
      />
    </div>
  );
}
