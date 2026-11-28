"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import {
  MOCK_WORDS,
  type Word,
} from "@/app/(main)/words/_components/mock-words";
import { Button, buttonStyles } from "@/components/ui";
import { useReview } from "@/features/review/review-store";

function BackLink({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/review"
      aria-label="단어 복습 목록으로"
      onClick={() => useReview.setState({ tab: "words" })}
      className={
        compact
          ? buttonStyles({ variant: "ghost", size: "icon" })
          : buttonStyles()
      }
    >
      {compact ? <X size={20} /> : "단어 복습 목록으로"}
    </Link>
  );
}

function Cards({ deck }: { deck: Word[] }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const word = deck[index];
  function advance() {
    useReview.getState().markReviewed(word.id);
    setFlipped(false);
    setIndex(index + 1);
  }
  return (
    <>
      <header className="flex items-center justify-between border-b border-border px-5 py-2">
        <h1 className="font-display text-lead font-semibold">단어 복습</h1>
        <BackLink compact />
      </header>
      <main className="flex min-h-0 flex-1 items-center justify-center overflow-auto px-5 py-8">
        {word ? (
          <div className="my-auto w-full max-w-lg space-y-4">
            <div className="flex justify-between text-small text-foreground-muted">
              <span>플래시카드</span>
              <span aria-live="polite">
                {index + 1} / {deck.length}
              </span>
            </div>
            <section
              aria-live="polite"
              className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface p-7 text-center shadow-sm"
            >
              <h2 className="font-display text-h2 font-semibold">
                {word.term}
              </h2>
              {!flipped && word.pronunciation && (
                <p className="text-foreground-muted">{word.pronunciation}</p>
              )}
              {flipped && (
                <>
                  <p className="font-medium">{word.meaning}</p>
                  {word.note && (
                    <p className="whitespace-pre-line text-small text-foreground-muted">
                      {word.note}
                    </p>
                  )}
                </>
              )}
            </section>
            <div className="flex gap-2">
              {flipped && (
                <Button variant="secondary" onClick={() => setFlipped(false)}>
                  앞면 보기
                </Button>
              )}
              <Button
                className="flex-1"
                onClick={flipped ? advance : () => setFlipped(true)}
              >
                {!flipped
                  ? "뜻 보기"
                  : index + 1 === deck.length
                    ? "복습 완료"
                    : "다음 단어"}
              </Button>
            </div>
          </div>
        ) : (
          <section className="space-y-5 text-center">
            <h2 className="font-display text-h3 font-semibold">
              {deck.length
                ? `단어 ${deck.length}개 복습 완료`
                : "선택한 단어가 없어요"}
            </h2>
            <BackLink />
          </section>
        )}
      </main>
    </>
  );
}

function WordSession() {
  const ids = useSearchParams().get("ids") ?? "";
  const deck = [...new Set(ids.split(","))].flatMap(
    (id) => MOCK_WORDS.find((word) => word.id === id) ?? [],
  );
  return <Cards key={ids} deck={deck} />;
}

export default function WordReviewPage() {
  return (
    <Suspense fallback={<p className="p-5">단어 불러오는 중…</p>}>
      <WordSession />
    </Suspense>
  );
}
