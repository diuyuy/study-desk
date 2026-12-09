"use client";

import { useEffect, useEffectEvent } from "react";

type WordSelectionShortcutsOptions = {
  active: boolean;
  modalOpen: boolean;
  allSelected: boolean;
  onExit: () => void;
  onSelectAll: () => void;
};

/** 입력 중인 곳에서는 Esc·전체 선택 단축키를 가로채지 않는다. */
function isEditableTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest("input, textarea, select, [role='combobox']") !== null)
  );
}

export function useWordSelectionShortcuts({
  active,
  modalOpen,
  allSelected,
  onExit,
  onSelectAll,
}: WordSelectionShortcutsOptions) {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (modalOpen || event.defaultPrevented || isEditableTarget(event.target))
      return;

    if (event.key === "Escape") {
      onExit();
      return;
    }

    // event.metaKey: windows에서는 window 키, mac에서는 cmd 키
    if (
      event.key.toLowerCase() === "a" &&
      (event.metaKey || event.ctrlKey) &&
      !event.shiftKey &&
      !event.altKey
    ) {
      event.preventDefault();
      if (!allSelected) onSelectAll();
    }
  });

  useEffect(() => {
    if (!active) return;
    document.addEventListener("keydown", onKeyDown);

    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active]);
}
