"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";

type Word = {
  term: string;
  pronunciation?: string;
  meaning: string;
  memo: string;
};

const deck: Word[] = [
  {
    term: "take for granted",
    meaning: "~을 당연하게 여기다",
    memo: "고마움을 모를 때 자주 씀. Don't take your health for granted.",
  },
  {
    term: "ubiquitous",
    pronunciation: "/juːˈbɪkwɪtəs/",
    meaning: "어디에나 있는, 아주 흔한",
    memo: "omnipresent 와 비슷. 기술 기사에서 자주 등장.",
  },
  {
    term: "meticulous",
    pronunciation: "/məˈtɪkjələs/",
    meaning: "꼼꼼한, 세심한",
    memo: "careful 보다 강한 뉘앙스. a meticulous plan",
  },
];

export function FlashcardDemo() {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const word = deck[index];

  const go = (next: number) => {
    setFlipped(false);
    setIndex((next + deck.length) % deck.length);
  };

  return (
    <div className="flex flex-col gap-5">
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? "앞면 보기" : "뜻 확인하기"}
        className="group block w-full rounded-card [perspective:1400px] focus-visible:outline-offset-4"
      >
        <div
          className={cn(
            "relative grid aspect-[5/3] w-full transition-transform duration-[420ms] ease-paper [transform-style:preserve-3d] sm:aspect-[5/3]",
            flipped && "[transform:rotateY(180deg)]",
          )}
        >
          {/* 앞면 */}
          <div className="index-card-rules col-start-1 row-start-1 flex flex-col items-start rounded-card border border-border bg-surface px-6 pt-4 pb-6 text-left shadow-lifted [backface-visibility:hidden] sm:px-10">
            <span className="text-small text-foreground-subtle">
              {index + 1} / {deck.length}
            </span>
            <div className="flex flex-1 flex-col justify-center gap-2">
              <p className="font-display text-h2 font-semibold sm:text-h1">
                {word.term}
              </p>
              {word.pronunciation && (
                <p className="text-lead text-foreground-muted">
                  {word.pronunciation}
                </p>
              )}
            </div>
            <span className="text-small text-foreground-subtle group-hover:text-foreground-muted">
              카드를 눌러 뜻 확인
            </span>
          </div>

          {/* 뒷면 */}
          <div className="index-card-rules col-start-1 row-start-1 flex flex-col items-start rounded-card border border-border bg-surface px-6 pt-4 pb-6 text-left shadow-lifted [backface-visibility:hidden] [transform:rotateY(180deg)] sm:px-10">
            <span className="text-small text-foreground-subtle">{word.term}</span>
            <div className="flex flex-1 flex-col justify-center gap-3">
              <p className="font-display text-h3 font-semibold sm:text-h2">
                <span className="marker">{word.meaning}</span>
              </p>
              <p className="max-w-measure text-body text-foreground-muted">
                {word.memo}
              </p>
            </div>
          </div>
        </div>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" onClick={() => go(index - 1)}>
          이전 카드
        </Button>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => go(index + 1)}>
            다시 볼게요
          </Button>
          <Button onClick={() => go(index + 1)}>외웠어요</Button>
        </div>
      </div>
    </div>
  );
}
