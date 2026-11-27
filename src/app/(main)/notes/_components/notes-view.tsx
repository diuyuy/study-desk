"use client";

import { useRef, useState } from "react";
import { moveNote } from "../_lib/move-note";
import {
  entries,
  initialNotes,
  type NoteEntry,
  type StudyNote,
} from "../mock-notes";
import { NoteDetail, type NotePatch } from "./note-detail";
import { NoteExplorer, type NoteSelection } from "./note-explorer";

export function NotesView() {
  // TODO(API): 서버 데이터로 교체하고 저장은 react-query mutation 으로 바꾼다.
  const [notes, setNotes] =
    useState<Record<string, StudyNote>>(initialNotes);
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

  function handleMove(movedId: string, targetPath: string[]) {
    setTree((previous) => moveNote(previous, movedId, targetPath));
    // 열려 있는 노트를 옮겼다면 상세 화면의 경로(breadcrumb)도 새 위치로 맞춘다.
    if (movedId === noteId) select({ noteId, path: targetPath });
    // 옮긴 노트가 보이도록 대상 폴더와 그 상위 폴더를 모두 펼친다.
    setExpansion((previous) => {
      const next = new Map(previous);
      targetPath.forEach((_, index) =>
        next.set(JSON.stringify(targetPath.slice(0, index + 1)), true),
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
