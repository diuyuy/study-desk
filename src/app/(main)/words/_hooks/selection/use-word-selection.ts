"use client";

import { useCallback, useMemo, useState } from "react";

type SelectionState = {
  /** 선택 모드 여부. 켜져 있으면 카드 클릭이 상세 열기 대신 선택 토글이 된다. */
  active: boolean;
  selected: ReadonlySet<string>;
  /** Shift 범위 선택의 기준점. 마지막으로 Shift 없이 클릭한 단어다. */
  anchor: string | null;
  /** 이 키가 바뀌면(필터·정렬·페이지 변경) 선택을 비운다. */
  resetKey: string;
};

const createState = (active: boolean, resetKey: string): SelectionState => ({
  active,
  selected: new Set(),
  anchor: null,
  resetKey,
});

/**
 * 단어 목록 다중 선택. 선택 범위는 현재 페이지로 한정한다.
 * - 선택 모드를 켠 동안에만 선택할 수 있다.
 * - 클릭: 선택에 넣거나 뺀다.
 * - Shift+클릭: 기준점부터 클릭한 단어까지 화면 순서대로 선택에 넣는다.
 * - resetKey 가 바뀌면 모드는 유지한 채 선택만 비운다.
 */
export function useWordSelection({
  pageIds,
  resetKey,
}: {
  /** 현재 페이지에 보이는 단어 ID (화면 순서) */
  pageIds: readonly string[];
  /** 필터·정렬·페이지를 묶은 키 */
  resetKey: string;
}) {
  const [state, setState] = useState(() => createState(false, resetKey));

  // 페이지·필터가 바뀌면 렌더 중에 바로 비운다(이펙트로 한 박자 늦게 비우지 않는다).
  if (state.resetKey !== resetKey) {
    setState(createState(state.active, resetKey));
  }

  // 삭제 등으로 현재 페이지에서 사라진 단어는 선택에서 뺀다.
  const pageIdSet = useMemo(() => new Set(pageIds), [pageIds]);
  const selected = useMemo(
    () => new Set([...state.selected].filter((id) => pageIdSet.has(id))),
    [state.selected, pageIdSet],
  );

  const count = selected.size;
  const allSelected = pageIds.length > 0 && count === pageIds.length;
  const someSelected = count > 0 && !allSelected;

  // Esc 처리 등 document 이벤트에 붙일 때 매 렌더 다시 등록하지 않도록 고정한다.
  const enter = useCallback(
    () => setState((s) => (s.active ? s : { ...s, active: true })),
    [],
  );
  const exit = useCallback(
    () => setState((s) => createState(false, s.resetKey)),
    [],
  );
  const clear = useCallback(
    () => setState((s) => createState(s.active, s.resetKey)),
    [],
  );

  function toggle(id: string, { shiftKey = false } = {}) {
    if (!state.active) return;

    const anchorIndex = state.anchor ? pageIds.indexOf(state.anchor) : -1;
    const index = pageIds.indexOf(id);

    if (shiftKey && anchorIndex !== -1 && index !== -1) {
      const [from, to] =
        anchorIndex < index ? [anchorIndex, index] : [index, anchorIndex];
      const next = new Set(selected); // selected는 현재 선택된 단어들

      for (const rangeId of pageIds.slice(from, to + 1)) next.add(rangeId);

      setState({ ...state, selected: next });
      return;
    }

    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);

    setState({ ...state, selected: next, anchor: id });
  }

  /** 현재 페이지가 모두 선택돼 있으면 비우고, 아니면 모두 선택한다. */
  function toggleAll() {
    if (!state.active) return;

    setState({
      ...state,
      selected: allSelected ? new Set() : new Set(pageIds),
      anchor: null,
    });
  }

  return {
    active: state.active,
    selected,
    selectedIds: [...selected],
    count,
    allSelected,
    someSelected,
    isSelected: (id: string) => selected.has(id),
    enter,
    exit,
    clear,
    toggle,
    toggleAll,
  };
}
