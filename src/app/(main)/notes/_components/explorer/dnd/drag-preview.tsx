"use client";

import { useDragOperation } from "@dnd-kit/react";
import type { NoteSummaryDto } from "@/shared/schemas/notes";
import {
  ArrowRight,
  Ban,
  Files,
  FileText,
  Folder,
  type LucideIcon,
} from "lucide-react";
import {
  type DragData,
  type DropBlockReason,
  type DropTargetData,
  dropBlockReason,
} from "../../../_lib/drag-drop";
import { displayTitle } from "../../../_lib/note-tree";

const BLOCK_MESSAGES: Record<DropBlockReason | "outside", string> = {
  "same-place": "이미 이 폴더에 있어요",
  "into-self": "옮기는 폴더 안으로는 옮길 수 없어요",
  "name-conflict": "같은 이름의 폴더가 있어요",
  outside: "탐색기 안에 놓아 주세요",
};

/**
 * 드래그하는 동안 포인터를 따라다니는 카드. 무엇을(몇 개) 어디로 옮기는지 보여 준다.
 * DragOverlay 는 원래 항목 크기로 고정되므로 카드는 그 위에 겹쳐 넘치게 그린다.
 */
export function DragPreview({
  data,
  notes,
}: {
  data: DragData;
  notes: Readonly<Record<string, NoteSummaryDto>>;
}) {
  const { target } = useDragOperation();
  const dropTarget = target?.data as DropTargetData | undefined;
  const reason = dropTarget ? dropBlockReason(data, dropTarget) : "outside";
  const { icon: Icon, label } = describe(data, notes);

  return (
    <div className="pointer-events-none absolute top-0 left-0 w-max max-w-72 rounded-control border border-border bg-surface px-3 py-2 shadow-lg">
      <p className="flex items-center gap-2 text-small font-medium">
        <Icon aria-hidden className="size-4 shrink-0 text-interactive" />
        <span className="truncate">{label}</span>
      </p>
      {reason === null ? (
        <p className="mt-1 flex items-center gap-2 text-caption text-foreground-muted">
          <ArrowRight
            aria-hidden
            className="size-4 shrink-0 text-interactive"
          />
          <span className="truncate">
            {dropTarget?.path.length ? dropTarget.path.join(" / ") : "최상위"}
          </span>
        </p>
      ) : (
        <p
          className={`mt-1 flex items-center gap-2 text-caption ${reason === "same-place" || reason === "outside" ? "text-foreground-muted" : "text-danger"}`}
        >
          <Ban aria-hidden className="size-4 shrink-0" />
          {BLOCK_MESSAGES[reason]}
        </p>
      )}
    </div>
  );
}

function describe(
  data: DragData,
  notes: Readonly<Record<string, NoteSummaryDto>>,
): { icon: LucideIcon; label: string } {
  if (data.kind === "selection") {
    return { icon: Files, label: `${data.count}개 항목` };
  }
  if (data.kind === "folder") {
    return {
      icon: Folder,
      label: data.folderPath[data.folderPath.length - 1],
    };
  }
  const note = notes[data.noteId];
  return { icon: FileText, label: note ? displayTitle(note) : "노트" };
}
