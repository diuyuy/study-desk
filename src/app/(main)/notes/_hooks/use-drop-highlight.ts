import { useDragOperation } from "@dnd-kit/react";
import type { TopLevelSelection } from "../_lib/entry-selection";
import { hasChildFolder, isPathPrefix, samePath } from "../_lib/move-entry";
import type { NoteEntry } from "../_lib/note-tree";

/**
 * 드래그 중인 항목에 실어 두는 정보. parentPath 는 지금 들어 있는 폴더(빈 배열이면 루트)다.
 * 다중 선택된 항목을 끌면 선택 전체(가장 위 항목만)를 싣는다.
 */
export type DragData =
  | { kind: "note"; noteId: string; parentPath: string[] }
  | { kind: "folder"; folderPath: string[]; parentPath: string[] }
  | { kind: "selection"; selection: TopLevelSelection; count: number };
/** 드롭 대상(폴더 또는 루트)에 실어 두는 정보. path 가 빈 배열이면 루트다. */
export type DropTargetData = { path: string[]; children: NoteEntry[] };

/**
 * 놓을 수 없는 이유. 미리보기 카드에 보여 준다.
 * - same-place: 이미 그 폴더에 있다. (여러 항목이면 모두 이미 있다)
 * - into-self: 옮기는 폴더 자신이나 그 하위 폴더다.
 * - name-conflict: 폴더는 이름 경로로 구분하므로 같은 이름의 폴더가 생기면 안 된다.
 */
export type DropBlockReason = "same-place" | "into-self" | "name-conflict";

/**
 * 드래그 중인 항목을 이 폴더에 놓을 수 없는 이유. 놓을 수 있으면 null.
 * 여러 항목은 하나라도 안 되면 아무것도 옮기지 않으며, 이미 대상 폴더에 있는 항목은 건너뛴다.
 */
export function dropBlockReason(
  data: DragData,
  target: DropTargetData,
): DropBlockReason | null {
  if (data.kind === "selection") {
    return selectionBlockReason(data.selection, target);
  }
  if (samePath(data.parentPath, target.path)) return "same-place";
  if (data.kind === "note") return null;
  if (isPathPrefix(data.folderPath, target.path)) return "into-self";
  const name = data.folderPath[data.folderPath.length - 1];
  return hasChildFolder(target.children, name) ? "name-conflict" : null;
}

function selectionBlockReason(
  { folderPaths, noteParentPaths }: TopLevelSelection,
  target: DropTargetData,
): DropBlockReason | null {
  if (folderPaths.some((folderPath) => isPathPrefix(folderPath, target.path))) {
    return "into-self";
  }
  const movingNames = folderPaths
    .filter((folderPath) => !samePath(folderPath.slice(0, -1), target.path))
    .map((folderPath) => folderPath[folderPath.length - 1]);
  if (
    new Set(movingNames).size !== movingNames.length ||
    movingNames.some((name) => hasChildFolder(target.children, name))
  ) {
    return "name-conflict";
  }
  const moves =
    movingNames.length > 0 ||
    noteParentPaths.some((parentPath) => !samePath(parentPath, target.path));
  return moves ? null : "same-place";
}

/** 드래그 중인 항목을 이 폴더에 놓았을 때 실제로 위치가 바뀌는지 */
export const canDrop = (data: DragData, target: DropTargetData) =>
  dropBlockReason(data, target) === null;

/** 드롭 대상이면서 놓았을 때 실제로 옮겨지는 경우에만 강조한다. */
export function useDropHighlight(
  isDropTarget: boolean,
  target: DropTargetData,
) {
  const { source } = useDragOperation();
  const data = source?.data as DragData | undefined;
  return isDropTarget && !!data && canDrop(data, target);
}
