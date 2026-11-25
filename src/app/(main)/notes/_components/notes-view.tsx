"use client";

import { useRef, useState } from "react";
import { derivative } from "../mock-notes";
import { NoteDetail } from "./note-detail";
import { NoteExplorer, type NoteSelection } from "./note-explorer";

export function NotesView() {
  const [{ note, path }, select] = useState<NoteSelection>({
    note: derivative,
    path: ["수학", "미적분"],
  });
  const [expansion, setExpansion] = useState(() => new Map<string, boolean>());
  const [reading, setReading] = useState(false);
  const lastButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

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

  return (
    <div className="flex h-full min-h-0">
      <NoteExplorer
        reading={reading}
        selected={note}
        expansion={expansion}
        onToggle={toggleFolder}
        onSelect={handleSelect}
      />
      <NoteDetail
        key={note.title}
        note={note}
        path={path}
        reading={reading}
        titleRef={title}
        onBack={handleBack}
      />
    </div>
  );
}
