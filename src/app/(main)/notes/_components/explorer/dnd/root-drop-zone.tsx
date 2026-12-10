"use client";

import { useDroppable } from "@dnd-kit/react";
import type { ReactNode } from "react";
import { useDropHighlight } from "../../../_hooks/explorer/use-drop-highlight";
import type { DropTargetData } from "../../../_lib/drag-drop";
import type { NoteEntry } from "../../../_lib/note-tree";
import {
  DRAG_TYPES,
  DROP_HIGHLIGHT,
  ROOT_COLLISION_PRIORITY,
} from "./constants";

/** 탐색기 전체를 루트 폴더 드롭 대상으로 삼는다. 폴더 위가 아니면 루트로 옮겨진다. */
export function RootDropZone({
  tree,
  children,
}: {
  tree: NoteEntry[];
  children: ReactNode;
}) {
  const dropData: DropTargetData = { path: [], children: tree };
  const { ref, isDropTarget } = useDroppable<DropTargetData>({
    id: "root",
    accept: DRAG_TYPES,
    collisionPriority: ROOT_COLLISION_PRIORITY,
    data: dropData,
  });
  const highlighted = useDropHighlight(isDropTarget, dropData);

  return (
    <nav
      ref={ref}
      aria-label="노트 탐색기"
      className={`h-full overflow-y-auto px-4 py-6 scrollbar-thin [scrollbar-color:var(--foreground-muted)_transparent] ${highlighted ? DROP_HIGHLIGHT : ""}`}
    >
      {children}
    </nav>
  );
}
