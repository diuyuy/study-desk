"use client";

import type { WordDto } from "@/shared/schemas/words";
import { WordCard } from "./word-card";

type WordListProps = {
  /** 현재 페이지의 단어들 */
  words: WordDto[];
  selectedTags: string[];
  onOpen: (id: string) => void;
  onToggleTag: (tag: string) => void;
};

export function WordList({
  words,
  selectedTags,
  onOpen,
  onToggleTag,
}: WordListProps) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {words.map((word) => (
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
  );
}
