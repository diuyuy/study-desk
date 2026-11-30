import type { NoteSummaryDto } from "@/shared/schemas/notes";
import { type NoteEntry, sortEntries } from "./note-tree";

/**
 * 탐색기 다중 선택의 키. 경로가 아니라 id 로 구분하므로 옮기거나 이름을 바꿔도 선택이 유지된다.
 * (폴더 펼침 상태는 경로를 키로 쓰는 것과 다르다.)
 */
export type EntryKey = `note:${string}` | `folder:${string}`;

export const noteKey = (id: string): EntryKey => `note:${id}`;
export const folderKey = (id: string): EntryKey => `folder:${id}`;

/** 지금 탐색기에 보이는 순서대로 항목 키를 나열한다. 접힌 폴더의 하위 항목은 빠진다. (Shift 범위 선택용) */
export function visibleOrder(
  items: NoteEntry[],
  notes: Readonly<Record<string, NoteSummaryDto>>,
  expansion: ReadonlyMap<string, boolean>,
  path: string[] = [],
): EntryKey[] {
  return sortEntries(items, notes).flatMap((item) => {
    if ("noteId" in item) return [noteKey(item.noteId)];
    const folderPath = [...path, item.folder];
    const open = expansion.get(JSON.stringify(folderPath)) ?? false;
    return [
      folderKey(item.id),
      ...(open
        ? visibleOrder(item.children, notes, expansion, folderPath)
        : []),
    ];
  });
}

/** `anchor` 부터 `target` 까지(양 끝 포함)의 키. 기준점이 보이지 않으면 `target` 만 돌려준다. */
export function rangeBetween(
  order: readonly EntryKey[],
  anchor: EntryKey,
  target: EntryKey,
): EntryKey[] {
  const from = order.indexOf(anchor);
  const to = order.indexOf(target);
  if (from === -1 || to === -1) return [target];
  return order.slice(Math.min(from, to), Math.max(from, to) + 1);
}

export type TopLevelSelection = {
  noteIds: string[];
  folderIds: string[];
  /** folderIds 와 같은 순서의 폴더 이름 경로. 펼침 상태를 옮기거나 정리할 때 쓴다. */
  folderPaths: string[][];
  /** noteIds 와 같은 순서로, 각 노트가 들어 있는 폴더 경로(루트면 빈 배열). 놓을 곳이 지금 위치와 같은지 볼 때 쓴다. */
  noteParentPaths: string[][];
};

/**
 * 선택한 항목 중 다른 선택 폴더 안에 들어 있지 않은 "가장 위" 항목만 고른다.
 * 하위 항목은 상위 폴더를 따라 함께 옮겨지거나 지워지므로 따로 다루지 않는다.
 */
export function topLevelSelection(
  items: NoteEntry[],
  selected: ReadonlySet<EntryKey>,
  path: string[] = [],
  result: TopLevelSelection = {
    noteIds: [],
    folderIds: [],
    folderPaths: [],
    noteParentPaths: [],
  },
): TopLevelSelection {
  for (const item of items) {
    if ("noteId" in item) {
      if (selected.has(noteKey(item.noteId))) {
        result.noteIds.push(item.noteId);
        result.noteParentPaths.push(path);
      }
      continue;
    }
    const folderPath = [...path, item.folder];
    if (selected.has(folderKey(item.id))) {
      result.folderIds.push(item.id);
      result.folderPaths.push(folderPath);
    } else {
      topLevelSelection(item.children, selected, folderPath, result);
    }
  }
  return result;
}
