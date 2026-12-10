"use client";

import { useDroppable } from "@dnd-kit/react";
import { useEffect } from "react";
import { useDropHighlight } from "../../../_hooks/explorer/use-drop-highlight";
import {
  canAcceptFolderDrop,
  type DragData,
  type DropTargetData,
} from "../../../_lib/drag-drop";
import type { NoteEntry } from "../../../_lib/note-tree";
import {
  AUTO_EXPAND_DELAY,
  DRAG_TYPES,
  folderCollisionPriority,
} from "./constants";
import { useNoteTree } from "../note-tree-context";

/**
 * 폴더를 드롭 대상으로 만든다. 닫힌 폴더 위에 잠시 머무르면 펼친다.
 * ref 는 폴더의 <li> 전체(하위 항목 포함)에 붙인다.
 */
export function useFolderDrop({
  folderPath,
  children,
  open,
}: {
  folderPath: string[];
  children: NoteEntry[];
  open: boolean;
}) {
  const { onToggle } = useNoteTree();
  const key = JSON.stringify(folderPath);
  const dropData: DropTargetData = { path: folderPath, children };
  const { ref, isDropTarget } = useDroppable<DropTargetData>({
    id: `folder:${key}`,
    // 드래그 종류는 source.type 이 아니라 data.kind 로 판단한다.
    // (useDraggable 은 type 을 처음 만들 때만 쓰고 바뀌어도 반영하지 않지만 data 는 매번 반영한다)
    accept: (source) =>
      DRAG_TYPES.includes(String(source.type)) &&
      canAcceptFolderDrop(source.data as DragData, folderPath),
    collisionPriority: folderCollisionPriority(folderPath.length),
    data: dropData,
  });
  const highlighted = useDropHighlight(isDropTarget, dropData);

  // 드래그한 항목을 닫힌 폴더 위에 잠시 올려 두면 펼친다.
  useEffect(() => {
    if (!isDropTarget || open) return;
    const timer = window.setTimeout(
      () => onToggle(key, true),
      AUTO_EXPAND_DELAY,
    );
    return () => window.clearTimeout(timer);
  }, [isDropTarget, open, key, onToggle]);

  return { ref, highlighted };
}
