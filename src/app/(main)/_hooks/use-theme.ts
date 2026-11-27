"use client";

import { THEME_STORAGE_KEY, type Theme } from "@/lib/theme-state";
import { useSyncExternalStore } from "react";

/*
 * 테마의 원본은 <html data-theme> 속성이다. 색상은 globals.css 가 이 속성을 보고 처리하고,
 * 이 훅은 메뉴의 선택 상태처럼 JS 가 알아야 하는 곳에서만 쓴다.
 */

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): Theme {
  const value = document.documentElement.dataset.theme;
  return value === "light" || value === "dark" ? value : "system";
}

function getServerSnapshot(): Theme {
  return "system";
}

export function useTheme() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function setTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "system") {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = theme;
  }

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // 저장소를 쓸 수 없는 환경(시크릿 모드 등)에서는 이번 세션에서만 유지한다
  }

  listeners.forEach((listener) => listener());
}
