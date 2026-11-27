import type { NoteEntry } from "../mock-notes";

/**
 * 노트를 현재 위치에서 빼서 `target` 폴더(폴더 이름 경로, 빈 배열이면 루트)의 맨 끝에 넣는다.
 * 대상 폴더를 찾지 못하면 트리를 바꾸지 않는다.
 */
export function moveNote(
  tree: NoteEntry[],
  noteId: string,
  target: string[],
): NoteEntry[] {
  if (!hasFolder(tree, target)) return tree;
  return insertNote(removeNote(tree, noteId), { noteId }, target);
}

function hasFolder(items: NoteEntry[], [head, ...rest]: string[]): boolean {
  if (head === undefined) return true;
  const folder = items.find(
    (entry) => "folder" in entry && entry.folder === head,
  );
  return !!folder && "folder" in folder && hasFolder(folder.children, rest);
}

function removeNote(items: NoteEntry[], noteId: string): NoteEntry[] {
  return items
    .filter((entry) => !("noteId" in entry && entry.noteId === noteId))
    .map((entry) =>
      "folder" in entry
        ? { ...entry, children: removeNote(entry.children, noteId) }
        : entry,
    );
}

function insertNote(
  items: NoteEntry[],
  note: NoteEntry,
  [head, ...rest]: string[],
): NoteEntry[] {
  if (head === undefined) return [...items, note];
  return items.map((entry) =>
    "folder" in entry && entry.folder === head
      ? { ...entry, children: insertNote(entry.children, note, rest) }
      : entry,
  );
}
