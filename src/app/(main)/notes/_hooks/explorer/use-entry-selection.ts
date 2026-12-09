"use client";

import type { NoteSummaryDto } from "@/shared/schemas/notes";
import { type MouseEvent, useCallback, useMemo, useState } from "react";
import {
  type EntryKey,
  rangeBetween,
  visibleOrder,
} from "../../_lib/entry-selection";
import type { NoteEntry } from "../../_lib/note-tree";

type SelectionState = {
  selected: ReadonlySet<EntryKey>;
  /** Shift 범위 선택의 기준점. 마지막으로 ⌘/Ctrl 클릭한 항목이다. */
  anchor: EntryKey | null;
};

const EMPTY: SelectionState = { selected: new Set(), anchor: null };

const existsIn =
  (
    notes: Readonly<Record<string, NoteSummaryDto>>,
    folderPathById: ReadonlyMap<string, string[]>,
  ) =>
  (key: EntryKey) => {
    const [kind, id] = key.split(":") as ["note" | "folder", string];
    return kind === "note" ? id in notes : folderPathById.has(id);
  };

/** macOS 에서는 Ctrl+클릭이 우클릭이므로 ⌘ 를, 그 밖에서는 Ctrl 을 선택 토글 키로 쓴다. */
function isToggleClick(event: MouseEvent) {
  const mac = /Mac|iPhone|iPad/.test(navigator.userAgent);
  return mac ? event.metaKey : event.ctrlKey;
}

/**
 * 탐색기 다중 선택(데스크톱 전용).
 * - ⌘/Ctrl+클릭: 선택에 넣거나 뺀다.
 * - Shift+클릭: 기준점부터 지금 보이는 순서대로 범위를 선택한다.
 * - 그냥 클릭: 선택을 비우고 원래 동작(노트 열기·폴더 여닫기)을 하게 둔다.
 */
export function useEntrySelection({
  tree,
  notes,
  folderPathById,
  expansion,
  activeKey,
}: {
  tree: NoteEntry[];
  notes: Readonly<Record<string, NoteSummaryDto>>;
  folderPathById: ReadonlyMap<string, string[]>;
  expansion: ReadonlyMap<string, boolean>;
  /** 지금 열려 있는 노트. 선택을 처음 시작할 때 함께 선택해 기준점으로 삼는다. */
  activeKey: EntryKey | null;
}) {
  const [state, setState] = useState<SelectionState>(EMPTY);

  // 지워진 항목(다른 곳에서 삭제됐거나 트리를 다시 불러온 경우)은 선택에서 뺀다.
  const exists = useMemo(
    () => existsIn(notes, folderPathById),
    [notes, folderPathById],
  );
  const selected = useMemo(
    () => new Set([...state.selected].filter(exists)),
    [state.selected, exists],
  );
  const usableActiveKey = activeKey && exists(activeKey) ? activeKey : null;

  // Esc 처리를 document 에 붙일 때 매 렌더 다시 등록하지 않도록 고정한다.
  const clear = useCallback(() => setState(EMPTY), []);

  /** 선택 키가 눌린 클릭이면 선택을 바꾸고 true 를 돌려준다. 아니면 선택을 비우고 false. */
  function handleItemClick(event: MouseEvent, key: EntryKey) {
    if (event.shiftKey) {
      const anchor =
        state.anchor && exists(state.anchor)
          ? state.anchor
          : (usableActiveKey ?? key);
      const order = visibleOrder(tree, notes, expansion);
      setState({ selected: new Set(rangeBetween(order, anchor, key)), anchor });
      return true;
    }

    if (isToggleClick(event)) {
      const next = new Set(selected);
      // 노트를 열어 둔 채 처음 ⌘/Ctrl+클릭하면 열린 노트도 함께 선택한다.
      if (next.size === 0 && usableActiveKey && usableActiveKey !== key) {
        next.add(usableActiveKey);
      }
      if (next.has(key)) next.delete(key);
      else next.add(key);
      setState({ selected: next, anchor: key });
      return true;
    }

    if (state.selected.size || state.anchor) clear();
    return false;
  }

  return {
    selected,
    isSelected: (key: EntryKey) => selected.has(key),
    handleItemClick,
    clear,
  };
}
