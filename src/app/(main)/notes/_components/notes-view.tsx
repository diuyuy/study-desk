"use client";

import { useRef, useState } from "react";
import { initialNotes, type StudyNote } from "../mock-notes";
import { NoteDetail, type NotePatch } from "./note-detail";
import { NoteExplorer, type NoteSelection } from "./note-explorer";

export function NotesView() {
  // TODO(API): 서버 데이터로 교체하고 저장은 react-query mutation 으로 바꾼다.
  const [notes, setNotes] =
    useState<Record<string, StudyNote>>(initialNotes);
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
