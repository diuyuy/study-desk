import type { FolderEntry, NoteEntry } from "./note-tree";

export function samePath(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((name, index) => name === b[index]);
}

export function isPathPrefix(
  prefix: readonly string[],
  path: readonly string[],
) {
  return (
    prefix.length <= path.length &&
    prefix.every((name, index) => name === path[index])
  );
}

export function movedFolderPath(folderPath: string[], target: string[]) {
  return [...target, folderPath[folderPath.length - 1]];
}

export function rebasePath(path: string[], from: string[], to: string[]) {
  return isPathPrefix(from, path) ? [...to, ...path.slice(from.length)] : path;
}

function childrenAt(
  items: NoteEntry[],
  [head, ...rest]: readonly string[],
): NoteEntry[] | undefined {
  if (head === undefined) return items;
  const folder = items.find(
    (entry): entry is FolderEntry => "folder" in entry && entry.folder === head,
  );
  return folder && childrenAt(folder.children, rest);
}

export function hasChildFolder(children: NoteEntry[], name: string) {
  return children.some((entry) => "folder" in entry && entry.folder === name);
}

export function folderAt(
  tree: NoteEntry[],
  folderPath: readonly string[],
): FolderEntry | undefined {
  const name = folderPath[folderPath.length - 1];
  return childrenAt(tree, folderPath.slice(0, -1))?.find(
    (entry): entry is FolderEntry => "folder" in entry && entry.folder === name,
  );
}

export function collectContents(items: NoteEntry[]): {
  noteIds: string[];
  folderCount: number;
} {
  return items.reduce<{ noteIds: string[]; folderCount: number }>(
    (acc, entry) => {
      if ("noteId" in entry)
        return { ...acc, noteIds: [...acc.noteIds, entry.noteId] };
      const inner = collectContents(entry.children);
      return {
        noteIds: [...acc.noteIds, ...inner.noteIds],
        folderCount: acc.folderCount + 1 + inner.folderCount,
      };
    },
    { noteIds: [], folderCount: 0 },
  );
}
