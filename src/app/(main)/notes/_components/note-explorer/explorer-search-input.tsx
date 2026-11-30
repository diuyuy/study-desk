"use client";

import { Search, X } from "lucide-react";
import type { KeyboardEvent, RefObject } from "react";

/** 탐색기 상단의 제목 검색창. Esc 나 우측 ✕ 버튼으로 닫는다. */
export function ExplorerSearchInput({
  id,
  inputRef,
  query,
  onQueryChange,
  onClose,
}: {
  id: string;
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (query: string) => void;
  onClose: () => void;
}) {
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  return (
    <div id={id} className="relative mb-3 px-1">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-foreground-muted"
      />
      <input
        ref={inputRef}
        type="search"
        value={query}
        aria-label="노트 제목 검색"
        placeholder="제목 검색"
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={handleKeyDown}
        className="h-9 w-full rounded-control border border-border-strong bg-surface ps-8 pe-8 text-small text-foreground placeholder:text-foreground-subtle hover:border-foreground-subtle focus-visible:border-interactive focus-visible:ring-3 focus-visible:ring-interactive-wash focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {/* 모바일처럼 Esc 키가 없는 환경에서도 검색창을 닫을 수 있게 항상 보여 준다. */}
      <button
        type="button"
        aria-label="검색 닫기"
        onClick={onClose}
        className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-control text-foreground-muted hover:bg-surface-sunken hover:text-foreground"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}
