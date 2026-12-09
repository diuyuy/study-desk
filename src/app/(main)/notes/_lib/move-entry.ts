import type { FolderEntry, NoteEntry } from "./note-tree";

/** 두 경로가 완전히 동일한지(길이와 각 폴더 이름이 모두 같은지) 확인한다. */
export function samePath(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((name, index) => name === b[index]);
}

/** `prefix` 경로가 `path`의 상위(또는 동일) 경로인지 확인한다. 예: [a]는 [a, b]의 접두사다. */
export function isPathPrefix(
  prefix: readonly string[],
  path: readonly string[],
) {
  return (
    prefix.length <= path.length &&
    prefix.every((name, index) => name === path[index])
  );
}

/** 폴더를 `target` 폴더 아래로 옮겼을 때의 새 경로를 계산한다. 폴더 이름(마지막 항목)은 그대로 유지된다. */
export function movedFolderPath(folderPath: string[], target: string[]) {
  return [...target, folderPath[folderPath.length - 1]];
}

/**
 * `path`가 `from` 경로 아래에 있으면 그 접두사를 `to`로 바꾼 새 경로를 반환한다.
 * 해당하지 않으면 원래 경로를 그대로 반환한다. (폴더 이동 후 하위 항목 경로 갱신용)
 */
export function rebasePath(path: string[], from: string[], to: string[]) {
  return isPathPrefix(from, path) ? [...to, ...path.slice(from.length)] : path;
}

/**
 * 트리에서 `path`에 해당하는 폴더의 하위 항목 배열을 찾는다.
 * 빈 경로면 `items`(루트)를 그대로 반환하고, 중간에 폴더가 없으면 undefined를 반환한다.
 */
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

/** 주어진 항목 배열 안에 같은 이름의 폴더가 이미 있는지 확인한다. (이름 중복 검사용) */
export function hasChildFolder(children: NoteEntry[], name: string) {
  return children.some((entry) => "folder" in entry && entry.folder === name);
}

/** 트리에서 `folderPath`에 해당하는 폴더 엔트리를 찾는다. 없으면 undefined를 반환한다. */
export function folderAt(
  tree: NoteEntry[],
  folderPath: readonly string[],
): FolderEntry | undefined {
  const name = folderPath[folderPath.length - 1];
  return childrenAt(tree, folderPath.slice(0, -1))?.find(
    (entry): entry is FolderEntry => "folder" in entry && entry.folder === name,
  );
}

/**
 * 항목들 아래에 있는 모든 노트 ID와 폴더 개수를 재귀적으로 모은다.
 * 폴더 자신도 카운트에 포함되며, 하위 폴더 안의 내용까지 전부 포함된다. (삭제 확인 등에 사용)
 */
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
