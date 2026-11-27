import type { NoteEntry } from "../mock-notes";

type FolderEntry = Extract<NoteEntry, { folder: string }>;

export function samePath(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((name, index) => name === b[index]);
}

/** `path` 가 `prefix` 와 같거나 그 하위 경로인지 확인한다. */
export function isPathPrefix(
  prefix: readonly string[],
  path: readonly string[],
) {
  return (
    prefix.length <= path.length &&
    prefix.every((name, index) => name === path[index])
  );
}

/** `folderPath` 폴더를 `target` 폴더로 옮겼을 때의 새 경로 */
export function movedFolderPath(folderPath: string[], target: string[]) {
  return [...target, folderPath[folderPath.length - 1]];
}

/** `path` 가 옮겨진 폴더 안을 가리키면 새 위치 기준 경로로, 아니면 그대로 돌려준다. */
export function rebasePath(path: string[], from: string[], to: string[]) {
  return isPathPrefix(from, path) ? [...to, ...path.slice(from.length)] : path;
}

/** 폴더 이름 경로에 해당하는 폴더의 하위 항목. 빈 경로면 루트, 없으면 undefined. */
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

/**
 * 노트를 현재 위치에서 빼서 `target` 폴더(폴더 이름 경로, 빈 배열이면 루트)에 넣는다.
 * 대상 폴더를 찾지 못하면 트리를 바꾸지 않는다.
 */
export function moveNote(
  tree: NoteEntry[],
  noteId: string,
  target: string[],
): NoteEntry[] {
  if (!childrenAt(tree, target)) return tree;
  return insertAt(
    removeWhere(tree, (entry) => "noteId" in entry && entry.noteId === noteId),
    { noteId },
    target,
  );
}

/**
 * `folderPath` 폴더를 하위 항목째로 `target` 폴더 아래로 옮긴다.
 * 폴더는 이름 경로로 구분하므로 자기 자신·하위 폴더로 옮기거나,
 * 대상에 같은 이름의 폴더가 이미 있으면 트리를 바꾸지 않는다.
 */
export function moveFolder(
  tree: NoteEntry[],
  folderPath: string[],
  target: string[],
): NoteEntry[] {
  const name = folderPath[folderPath.length - 1];
  const parent = childrenAt(tree, folderPath.slice(0, -1));
  const folder = parent?.find(
    (entry): entry is FolderEntry => "folder" in entry && entry.folder === name,
  );
  const targetChildren = childrenAt(tree, target);
  if (
    !folder ||
    !targetChildren ||
    isPathPrefix(folderPath, target) ||
    hasChildFolder(targetChildren, name)
  ) {
    return tree;
  }
  const removed = removeAt(
    tree,
    folderPath.slice(0, -1),
    (entry) => entry === folder,
  );
  return insertAt(removed, folder, target);
}

/** 트리 전체에서 조건에 맞는 항목을 뺀다. */
function removeWhere(
  items: NoteEntry[],
  match: (entry: NoteEntry) => boolean,
): NoteEntry[] {
  return items
    .filter((entry) => !match(entry))
    .map((entry) =>
      "folder" in entry
        ? { ...entry, children: removeWhere(entry.children, match) }
        : entry,
    );
}

/** `path` 폴더의 바로 아래에서만 조건에 맞는 항목을 뺀다. */
function removeAt(
  items: NoteEntry[],
  [head, ...rest]: readonly string[],
  match: (entry: NoteEntry) => boolean,
): NoteEntry[] {
  if (head === undefined) return items.filter((entry) => !match(entry));
  return items.map((entry) =>
    "folder" in entry && entry.folder === head
      ? { ...entry, children: removeAt(entry.children, rest, match) }
      : entry,
  );
}

function insertAt(
  items: NoteEntry[],
  added: NoteEntry,
  [head, ...rest]: readonly string[],
): NoteEntry[] {
  if (head === undefined) return [...items, added];
  return items.map((entry) =>
    "folder" in entry && entry.folder === head
      ? { ...entry, children: insertAt(entry.children, added, rest) }
      : entry,
  );
}

/** 폴더 이름 경로에 해당하는 폴더. 없으면 undefined. */
export function folderAt(
  tree: NoteEntry[],
  folderPath: readonly string[],
): FolderEntry | undefined {
  const name = folderPath[folderPath.length - 1];
  return childrenAt(tree, folderPath.slice(0, -1))?.find(
    (entry): entry is FolderEntry => "folder" in entry && entry.folder === name,
  );
}

/** 하위 폴더까지 모두 훑어 들어 있는 노트 id 와 폴더 수를 센다. */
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

/**
 * `folderPath` 폴더의 이름을 바꾼다.
 * 폴더가 없거나 같은 위치에 이미 그 이름의 폴더가 있으면 트리를 바꾸지 않는다.
 */
export function renameFolder(
  tree: NoteEntry[],
  folderPath: string[],
  name: string,
): NoteEntry[] {
  const parentPath = folderPath.slice(0, -1);
  const siblings = childrenAt(tree, parentPath);
  const folder = folderAt(tree, folderPath);
  if (!siblings || !folder || hasChildFolder(siblings, name)) return tree;
  return updateChildrenAt(tree, parentPath, (children) =>
    children.map((entry) =>
      entry === folder ? { ...folder, folder: name } : entry,
    ),
  );
}

/** `folderPath` 폴더를 하위 항목째로 트리에서 뺀다. */
export function removeFolder(
  tree: NoteEntry[],
  folderPath: string[],
): NoteEntry[] {
  const folder = folderAt(tree, folderPath);
  if (!folder) return tree;
  return removeAt(tree, folderPath.slice(0, -1), (entry) => entry === folder);
}

/** `path` 폴더의 바로 아래 항목 목록을 바꾼다. */
function updateChildrenAt(
  items: NoteEntry[],
  [head, ...rest]: readonly string[],
  update: (children: NoteEntry[]) => NoteEntry[],
): NoteEntry[] {
  if (head === undefined) return update(items);
  return items.map((entry) =>
    "folder" in entry && entry.folder === head
      ? { ...entry, children: updateChildrenAt(entry.children, rest, update) }
      : entry,
  );
}

/** 노트를 트리에서 뺀다. */
export function removeNote(tree: NoteEntry[], noteId: string): NoteEntry[] {
  return removeWhere(
    tree,
    (entry) => "noteId" in entry && entry.noteId === noteId,
  );
}

/** 노트를 `target` 폴더(빈 배열이면 루트) 맨 뒤에 넣는다. 대상 폴더를 찾지 못하면 트리를 바꾸지 않는다. */
export function addNote(
  tree: NoteEntry[],
  noteId: string,
  target: string[],
): NoteEntry[] {
  if (!childrenAt(tree, target)) return tree;
  return insertAt(tree, { noteId }, target);
}

/**
 * `target` 폴더(빈 배열이면 루트) 맨 뒤에 빈 폴더를 넣는다.
 * 이름은 `nameFor` 에 그 폴더의 현재 하위 항목을 넘겨 정한다.
 * 대상 폴더를 찾지 못하거나 같은 이름의 폴더가 이미 있으면 트리를 바꾸지 않는다.
 */
export function addFolder(
  tree: NoteEntry[],
  target: string[],
  nameFor: (siblings: NoteEntry[]) => string,
): NoteEntry[] {
  const siblings = childrenAt(tree, target);
  if (!siblings) return tree;
  const name = nameFor(siblings);
  if (hasChildFolder(siblings, name)) return tree;
  return insertAt(tree, { folder: name, children: [] }, target);
}
