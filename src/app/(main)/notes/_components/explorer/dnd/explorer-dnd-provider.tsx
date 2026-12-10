"use client";

import type { NoteSummaryDto } from "@/shared/schemas/notes";
import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { type ReactNode, useState } from "react";
import {
  canDrop,
  type DragData,
  type DropTargetData,
  type MoveRequest,
  toMoveRequest,
} from "../../../_lib/drag-drop";
import { DragPreview } from "./drag-preview";

/**
 * 탐색기의 드래그 앤 드롭. 놓았을 때 실제로 위치가 바뀌면 onMove 를 호출한다.
 * children 에는 지금 끌고 있는 항목(드래그 중이 아니면 null)을 넘긴다.
 */
export function ExplorerDndProvider({
  notes,
  onMove,
  children,
}: {
  notes: Readonly<Record<string, NoteSummaryDto>>;
  onMove: (request: MoveRequest) => void;
  children: (activeDrag: DragData | null) => ReactNode;
}) {
  const [activeDrag, setActiveDrag] = useState<DragData | null>(null);

  return (
    <DragDropProvider
      onDragStart={(event) =>
        setActiveDrag((event.operation.source?.data as DragData) ?? null)
      }
      onDragEnd={(event) => {
        setActiveDrag(null);
        const { source, target } = event.operation;

        if (event.canceled || !source || !target) return;

        const data = source.data as DragData;
        const dropTarget = target.data as DropTargetData;

        if (!canDrop(data, dropTarget)) return;

        onMove(toMoveRequest(data, dropTarget.path));
      }}
    >
      {children(activeDrag)}
      {/* 원래 자리로 돌아가는 기본 애니메이션은 카드와 항목 모양이 달라 어색하므로 끈다. */}
      <DragOverlay dropAnimation={null}>
        {(source) => (
          <DragPreview data={source.data as DragData} notes={notes} />
        )}
      </DragOverlay>
    </DragDropProvider>
  );
}
