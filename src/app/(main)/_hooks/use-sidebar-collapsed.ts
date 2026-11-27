"use client";

import {
  SIDEBAR_COLLAPSED_VALUE,
  SIDEBAR_STORAGE_KEY,
} from "@/lib/sidebar-state";
import { useSyncExternalStore } from "react";

/*
 * 접힘 상태의 원본은 <html data-sidebar> 속성이다.
 * 레이아웃 스타일은 CSS(sidebar-collapsed: variant)가 이 속성을 보고 처리하고,
 * 이 훅은 aria 속성이나 title 처럼 JS 가 알아야 하는 곳에서만 쓴다.
 */

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return document.documentElement.dataset.sidebar === SIDEBAR_COLLAPSED_VALUE;
}

function getServerSnapshot() {
  return false;
}

export function useSidebarCollapsed() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function setSidebarCollapsed(collapsed: boolean) {
  const root = document.documentElement;
  if (collapsed) {
    root.dataset.sidebar = SIDEBAR_COLLAPSED_VALUE;
  } else {
    delete root.dataset.sidebar;
  }

  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
  } catch {
    // 저장소를 쓸 수 없는 환경(시크릿 모드 등)에서는 이번 세션에서만 유지한다
  }

  listeners.forEach((listener) => listener());
}
