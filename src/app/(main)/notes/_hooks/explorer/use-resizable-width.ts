"use client";

import {
  EXPLORER_WIDTH,
  EXPLORER_WIDTH_STORAGE_KEY,
  EXPLORER_WIDTH_VAR,
} from "@/lib/note-explorer-state";
import {
  useRef,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";

/**
 * 탐색기를 넓혀도 본문 영역에 최소한 이만큼은 남긴다.
 * 창 크기가 바뀔 때는 note-explorer/index.tsx 의 CSS(min(...)) 가 같은 값으로 제한하므로 함께 바꿔야 한다.
 */
const DETAIL_MIN_WIDTH = 360;

function clamp(value: number, max: number = EXPLORER_WIDTH.max) {
  return Math.round(
    Math.min(
      Math.max(value, EXPLORER_WIDTH.min),
      Math.max(max, EXPLORER_WIDTH.min),
    ),
  );
}

/*
 * 너비의 원본은 <html> 의 --explorer-width CSS 변수다.
 * 첫 페인트 전에 root layout 의 인라인 스크립트(explorerWidthInitScript)가 저장된 값을 넣고,
 * 레이아웃은 CSS 가 이 변수를 보고 처리한다. 이 store 는 aria 값처럼 JS 가 알아야 하는 곳에서만 쓴다.
 */
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setWidthVar(width: number) {
  document.documentElement.style.setProperty(EXPLORER_WIDTH_VAR, `${width}px`);
}

function getSnapshot() {
  const value = Number.parseFloat(
    document.documentElement.style.getPropertyValue(EXPLORER_WIDTH_VAR),
  );
  return Number.isFinite(value) ? clamp(value) : EXPLORER_WIDTH.default;
}

function getServerSnapshot() {
  return EXPLORER_WIDTH.default;
}

function commitWidth(width: number) {
  setWidthVar(width);
  try {
    localStorage.setItem(EXPLORER_WIDTH_STORAGE_KEY, String(width));
  } catch {
    // 저장소를 쓸 수 없는 환경(시크릿 모드 등)에서는 이번 세션에서만 유지한다
  }
  listeners.forEach((listener) => listener());
}

/**
 * 탐색기 너비를 드래그/키보드로 조절한다.
 * 드래그 중에는 React 상태 대신 CSS 변수를 직접 갱신해 트리와 에디터가 매 프레임 리렌더링되지 않게 하고,
 * 드래그가 끝날 때 한 번만 저장한다.
 */
export function useResizableWidth(containerRef: RefObject<HTMLElement | null>) {
  const width = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const drag = useRef<{
    startX: number;
    startWidth: number;
    max: number;
    current: number;
  } | null>(null);

  /** 본문 최소 폭을 고려한 현재 최대 너비 */
  function getMaxWidth() {
    const parent = containerRef.current?.parentElement;
    if (!parent) return EXPLORER_WIDTH.max;

    return Math.min(
      EXPLORER_WIDTH.max,
      parent.getBoundingClientRect().width - DETAIL_MIN_WIDTH,
    );
  }

  /**
   * 화면에 실제로 그려진 너비.
   * 창이 좁아져 CSS 가 저장값보다 작게 제한하고 있을 수 있으므로, 조작은 저장값이 아닌 이 값에서 시작한다.
   */
  function getRenderedWidth() {
    const element = containerRef.current;
    return element ? clamp(element.getBoundingClientRect().width) : width;
  }

  function endDrag(event: PointerEvent<HTMLElement>) {
    const state = drag.current;
    if (!state) return;

    drag.current = null;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    document.body.style.removeProperty("cursor");
    document.body.style.removeProperty("user-select");
    delete event.currentTarget.dataset.dragging;
    commitWidth(state.current);
  }

  const handleProps = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = "";
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      const startWidth = getRenderedWidth();
      drag.current = {
        startX: event.clientX,
        startWidth,
        max: getMaxWidth(),
        current: startWidth,
      };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const state = drag.current;
      if (!state) return;
      const next = clamp(
        state.startWidth + event.clientX - state.startX,
        state.max,
      );
      if (next === state.current) return;
      state.current = next;
      setWidthVar(next);
    },
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onDoubleClick() {
      commitWidth(EXPLORER_WIDTH.default);
    },
    onKeyDown(event: KeyboardEvent<HTMLElement>) {
      const max = getMaxWidth();
      const current = getRenderedWidth();
      let next: number;
      switch (event.key) {
        case "ArrowLeft":
          next = current - EXPLORER_WIDTH.step;
          break;
        case "ArrowRight":
          next = current + EXPLORER_WIDTH.step;
          break;
        case "Home":
          next = EXPLORER_WIDTH.min;
          break;
        case "End":
          next = max;
          break;
        case "Enter":
          next = EXPLORER_WIDTH.default;
          break;
        default:
          return;
      }
      event.preventDefault();
      commitWidth(clamp(next, max));
    },
  };

  return { width, handleProps };
}
