"use client";

import { createContext, use } from "react";
import type { NoteTreeContextValue } from "./types";

/**
 * 재귀로 그려지는 트리의 모든 항목이 공통으로 쓰는 데이터와 동작.
 * 깊이마다 props 로 넘기지 않고 여기서 꺼내 쓴다.
 */
export const NoteTreeContext = createContext<NoteTreeContextValue | null>(null);

export function useNoteTree() {
  const value = use(NoteTreeContext);
  if (!value) {
    throw new Error("useNoteTree 는 NoteTreeContext 안에서만 쓸 수 있어요.");
  }
  return value;
}
