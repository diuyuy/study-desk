import { useDragOperation } from "@dnd-kit/react";
import { hasChildFolder, isPathPrefix, samePath } from "../_lib/move-entry";
import type { NoteEntry } from "../_lib/note-tree";

/** 드래그 중인 항목에 실어 두는 정보. parentPath 는 지금 들어 있는 폴더(빈 배열이면 루트)다. */
export type DragData =
  | { kind: "note"; noteId: string; parentPath: string[] }
  | { kind: "folder"; folderPath: string[]; parentPath: string[] };
/** 드롭 대상(폴더 또는 루트)에 실어 두는 정보. path 가 빈 배열이면 루트다. */
export type DropTargetData = { path: string[]; children: NoteEntry[] };

/**
 * 드래그 중인 항목을 이 폴더에 놓았을 때 실제로 위치가 바뀌는지 판단한다.
 * - 이미 들어 있는 폴더면 바뀌지 않는다.
 * - 폴더는 이름 경로로 구분하므로 같은 이름의 폴더가 이미 있는 곳에는 놓을 수 없다.
 * (자기 자신·하위 폴더는 droppable 의 accept 에서 미리 걸러진다.)
 */
export function canDrop(data: DragData, target: DropTargetData) {
  if (samePath(data.parentPath, target.path)) return false;
  if (data.kind === "note") return true;
  const name = data.folderPath[data.folderPath.length - 1];
  return (
    !isPathPrefix(data.folderPath, target.path) &&
    !hasChildFolder(target.children, name)
  );
}

/** 드롭 대상이면서 놓았을 때 실제로 옮겨지는 경우에만 강조한다. */
export function useDropHighlight(
  isDropTarget: boolean,
  target: DropTargetData,
) {
  const { source } = useDragOperation();
  const data = source?.data as DragData | undefined;
  return isDropTarget && !!data && canDrop(data, target);
}
