"use client";

import { useId, useRef, useState } from "react";

/** 탐색기 상단 제목 검색창의 열림 상태와 검색어 */
export function useExplorerSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function open() {
    setIsOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  /** 검색창을 닫으면 검색어도 비우고 트리로 돌아간다. */
  function close({ restoreFocus = false } = {}) {
    setIsOpen(false);
    setQuery("");
    if (restoreFocus) {
      requestAnimationFrame(() => buttonRef.current?.focus());
    }
  }

  return {
    id,
    isOpen,
    query,
    setQuery,
    /** 검색어가 있어 트리 대신 검색 결과를 보여 주는 중 */
    searching: isOpen && query.trim() !== "",
    buttonRef,
    inputRef,
    open,
    close,
  };
}
