"use client";

import { useEffect, useRef, useState } from "react";
import type { Word } from "./mock-words";
import { WordCard } from "./word-card";

const PAGE_SIZE = 12;

type WordListProps = {
  words: Word[];
  selectedTags: string[];
  onOpen: (id: string) => void;
  onToggleTag: (tag: string) => void;
};

/**
 * 무한 스크롤 자리: 지금은 받은 배열을 PAGE_SIZE 만큼씩 늘려 보여준다.
 * API 연동 시 useInfiniteQuery 의 fetchNextPage 로 바꾸면 된다.
 * 필터가 바뀌면 부모가 key 를 바꿔 첫 페이지부터 다시 그린다.
 */
export function WordList({
  words,
  selectedTags,
  onOpen,
  onToggleTag,
}: WordListProps) {
  const [count, setCount] = useState(PAGE_SIZE);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const hasMore = count < words.length;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setCount((c) => c + PAGE_SIZE);
      },
      { rootMargin: "240px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
    // count 가 늘어난 뒤에도 센티널이 보이면 다시 관찰해서 다음 페이지를 불러온다
  }, [hasMore, count]);

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {words.slice(0, count).map((word) => (
          <li key={word.id} className="flex flex-col *:flex-1">
            <WordCard
              word={word}
              selectedTags={selectedTags}
              onOpen={onOpen}
              onToggleTag={onToggleTag}
            />
          </li>
        ))}
      </ul>
      {hasMore && <div ref={sentinelRef} aria-hidden className="h-px" />}
    </>
  );
}
