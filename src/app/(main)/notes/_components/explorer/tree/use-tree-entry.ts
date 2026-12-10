"use client";

import { PointerSensor, useDraggable } from "@dnd-kit/react";
import { type MouseEvent, useState } from "react";
import { useContextMenu } from "../../../../_hooks/use-context-menu";
import type { DragData } from "../../../_lib/drag-drop";
import type { EntryKey } from "../../../_lib/entry-selection";
import type { DeleteTarget } from "../types";
import { SELECTED } from "./selected";
import { useNoteTree } from "../note-tree-context";

/**
 * 트리 항목(폴더·노트)이 공통으로 갖는 동작.
 * 다중 선택, 끌기, 우클릭 메뉴, 이름 변경, 삭제 요청을 묶는다.
 */
export function useTreeEntry({
  entryKey,
  dragId,
  dragType,
  dragData,
  initialRenaming = false,
}: {
  entryKey: EntryKey;
  dragId: string;
  /** useDraggable 은 type 을 처음 값으로 고정하므로 바뀌지 않는 값만 넘긴다. */
  dragType: string;
  /** 이 항목 하나만 끌 때 실을 정보 */
  dragData: DragData;
  initialRenaming?: boolean;
}) {
  const {
    isEntrySelected,
    onEntryClick,
    selectionCount,
    onRequestSelectionDelete,
    selectionDrag,
    selectionDragging,
    onRequestDelete,
  } = useNoteTree();
  const { buttonRef, menuAt, openMenu, handleOpenChange, focusButton } =
    useContextMenu();
  const [renaming, setRenaming] = useState(initialRenaming);
  const selected = isEntrySelected(entryKey);

  const { ref: dragRef, isDragging } = useDraggable<DragData>({
    id: dragId,
    type: dragType,
    // 선택된 항목을 끌면 선택 전체를 함께 옮긴다. 선택 여부는 type 이 아니라 data 로 구분한다.
    data: (selected ? selectionDrag : null) ?? dragData,
    // 기본 KeyboardSensor 는 Enter/Space 로 드래그를 시작해 버튼의 동작(노트 열기·폴더 여닫기)을 가로채므로 포인터로만 드래그한다.
    sensors: [PointerSensor],
  });

  return {
    selected,
    /** 끌고 있어서 원래 자리를 흐리게 보여 줄지 */
    dimmed: isDragging || (selected && selectionDragging),
    menuOpen: menuAt !== null,
    /** 항목 버튼의 ref 콜백. 끌기와 메뉴 포커스 복원에 함께 쓴다. */
    attachButton: (node: HTMLButtonElement | null) => {
      dragRef(node);
      buttonRef.current = node;
    },
    /** ⌘/Ctrl·Shift 클릭이라 다중 선택으로 처리했으면 true. 아니면 원래 동작을 하면 된다. */
    handleSelectionClick: (event: MouseEvent) => onEntryClick(event, entryKey),
    openMenu,
    renaming,
    /** 이름 변경을 마쳤다. 새 이름 저장은 호출한 쪽이 한다. */
    finishRename: () => setRenaming(false),
    cancelRename: () => {
      setRenaming(false);
      focusButton();
    },
    requestDelete: (target: DeleteTarget) =>
      onRequestDelete(target, buttonRef.current),
    /** EntryContextMenu 에 공통으로 넘기는 props */
    menuProps: {
      menuAt,
      onOpenChange: handleOpenChange,
      onRename: () => setRenaming(true),
      bulkDelete:
        selected && selectionCount > 1
          ? {
              count: selectionCount,
              onDelete: () => onRequestSelectionDelete(buttonRef.current),
            }
          : undefined,
    },
  };
}

/**
 * 항목 버튼의 상태별 배경. 우선순위: 드롭 강조 > 다중 선택 > 열린 노트 > 메뉴 열림 > hover.
 */
export function entryStateClass({
  highlighted = false,
  selected,
  active = false,
  menuOpen,
  dimmed,
}: {
  highlighted?: boolean;
  selected: boolean;
  active?: boolean;
  menuOpen: boolean;
  dimmed: boolean;
}) {
  const background = highlighted
    ? "bg-interactive-wash"
    : selected
      ? SELECTED
      : active
        ? "bg-interactive-wash"
        : menuOpen
          ? "bg-surface-sunken"
          : "hover:bg-surface-sunken";
  return `${background} ${dimmed ? "opacity-50" : ""}`;
}
