"use client";

import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tag,
} from "@/components/ui";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import {
  isWordSort,
  WORD_SORTS,
  type WordFilters,
  type WordSort,
} from "../_hooks/word-utils";

const SEARCH_DEBOUNCE_MS = 300;

type WordsToolbarProps = {
  filters: WordFilters;
  allTags: string[];
  onQueryChange: (q: string) => void;
  onToggleTag: (tag: string) => void;
  onClearTags: () => void;
  onSortChange: (sort: WordSort) => void;
};

/**
 * 검색 입력은 로컬 상태로 즉시 반영하고 URL 에는 디바운스해서 쓴다.
 * 바깥에서 검색어를 초기화할 때는 부모가 key 를 바꿔 다시 마운트한다.
 */
export function WordsToolbar({
  filters,
  allTags,
  onQueryChange,
  onToggleTag,
  onClearTags,
  onSortChange,
}: WordsToolbarProps) {
  const [query, setQuery] = useState(filters.q);

  useEffect(() => {
    if (query === filters.q) return;
    const timer = window.setTimeout(
      () => onQueryChange(query),
      SEARCH_DEBOUNCE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [query, filters.q, onQueryChange]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-row gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-foreground-subtle"
          />
          <Input
            type="search"
            aria-label="단어 검색"
            placeholder="단어나 뜻으로 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select
          value={filters.sort}
          onValueChange={(v) => {
            if (isWordSort(v)) onSortChange(v);
          }}
        >
          <SelectTrigger aria-label="정렬" className="w-32 shrink-0 sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {WORD_SORTS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {allTags.length > 0 && (
        <div
          role="group"
          aria-label="태그 필터"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
        >
          <Tag
            selected={filters.tags.length === 0}
            onClick={onClearTags}
            className="shrink-0"
          >
            전체
          </Tag>
          {allTags.map((tag) => (
            <Tag
              key={tag}
              selected={filters.tags.includes(tag)}
              onClick={() => onToggleTag(tag)}
              className="shrink-0"
            >
              #{tag}
            </Tag>
          ))}
        </div>
      )}
    </div>
  );
}
