"use client";

import { useSearchParams } from "next/navigation";

const NOTE_PARAM = "note";

/**
 * 열린 노트는 `?note=<id>` 로 URL 에 남긴다. 새로 고침·공유·뒤로 가기에도 같은 노트가 열린다.
 */
export function useOpenNote() {
  const noteId = useSearchParams().get(NOTE_PARAM);

  /** 노트를 열거나(id) 닫는다(null). 브라우저 뒤로 가기로 이전 노트·목록으로 돌아갈 수 있게 기록을 쌓는다. */
  function navigateToNote(id: string | null, { replace = false } = {}) {
    const params = new URLSearchParams(window.location.search);
    if (id) params.set(NOTE_PARAM, id);
    else params.delete(NOTE_PARAM);
    const query = params.toString();
    const url = query ? `?${query}` : window.location.pathname;
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  }

  /** 열려 있던 노트가 지워졌으면 선택을 비우고 목록으로 돌아간다. */
  function closeIfRemoved(removed: ReadonlySet<string>) {
    if (noteId && removed.has(noteId)) navigateToNote(null, { replace: true });
  }

  return {
    noteId,
    /** 좁은 화면에서는 노트가 열려 있으면 상세 화면을, 아니면 탐색기를 보여 준다. */
    reading: noteId !== null,
    navigateToNote,
    closeIfRemoved,
  };
}

export type OpenNote = ReturnType<typeof useOpenNote>;
