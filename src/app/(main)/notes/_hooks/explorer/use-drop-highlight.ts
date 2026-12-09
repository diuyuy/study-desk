import { useDragOperation } from "@dnd-kit/react";
import { canDrop, type DragData, type DropTargetData } from "../../_lib/drag-drop";

/** 드롭 대상이면서 놓았을 때 실제로 옮겨지는 경우에만 강조한다. */
export function useDropHighlight(
  isDropTarget: boolean,
  target: DropTargetData,
) {
  const { source } = useDragOperation();
  const data = source?.data as DragData | undefined;
  return isDropTarget && !!data && canDrop(data, target);
}
