"use client";

import { EXPLORER_WIDTH } from "@/lib/note-explorer-state";
import type { useResizableWidth } from "../../../_hooks/explorer/use-resizable-width";

type ResizeHandleProps = {
  width: number;
  handleProps: ReturnType<typeof useResizableWidth>["handleProps"];
};

/**
 * 탐색기 오른쪽 가장자리의 너비 조절 핸들.
 * 실제로 잡히는 영역은 8px 이고, 화면에는 가운데 1px 선(기존 경계선 역할)만 보인다.
 */
export function ExplorerResizeHandle({
  width,
  handleProps,
}: ResizeHandleProps) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="탐색기 너비 조절"
      aria-valuenow={width}
      aria-valuemin={EXPLORER_WIDTH.min}
      aria-valuemax={EXPLORER_WIDTH.max}
      tabIndex={0}
      title="드래그해서 너비 조절 · 더블클릭으로 초기화"
      {...handleProps}
      className="group absolute inset-y-0 -inset-e-1 z-10 hidden w-2 cursor-col-resize touch-none outline-none md:block"
    >
      <span
        aria-hidden
        className="absolute inset-y-0 inset-s-1/2 w-px -translate-x-1/2 bg-border transition-[background-color,width] group-hover:w-0.5 group-hover:bg-interactive group-focus-visible:w-0.5 group-focus-visible:bg-interactive group-data-dragging:w-0.5 group-data-dragging:bg-interactive"
      />
    </div>
  );
}
