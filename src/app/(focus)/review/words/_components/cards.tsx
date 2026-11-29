import { useState } from "react";
import type { WordDto } from "@/shared/schemas/words";
import { useCompleteWordReviewMutation } from "@/app/(main)/review/_hooks/use-complete-word-review-mutation";
import { Button, toast } from "@/components/ui";
import { BackLink } from "./back-link";
import { Flashcard } from "./flashcard";

export function Cards({ deck }: { deck: WordDto[] }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const word = deck[index];
  const completeReview = useCompleteWordReviewMutation();
  function advance() {
    // 연달아 넘겨도 단어마다 실패를 알릴 수 있도록 mutate 대신 mutateAsync 를 쓴다.
    completeReview
      .mutateAsync(word.id)
      .catch(() =>
        toast.error("복습 기록을 저장하지 못했어요", {
          description: word.term,
        }),
      );
    setFlipped(false);
    setIndex(index + 1);
  }
  return (
    <>
      <header className="flex items-center gap-3 border-b border-border px-4 py-2 sm:gap-4 sm:px-5">
        <BackLink compact />
        <h1
          className={
            deck.length ? "sr-only" : "font-display text-lead font-semibold"
          }
        >
          단어 복습
        </h1>
        {deck.length > 0 && (
          <>
            <div
              role="progressbar"
              aria-label="단어 복습 진행률"
              aria-valuemin={0}
              aria-valuemax={deck.length}
              aria-valuenow={index}
              aria-valuetext={`전체 ${deck.length}개 중 ${index}개 완료`}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-border"
            >
              <div
                className="h-full origin-left rounded-full bg-interactive transition-transform duration-300 motion-reduce:transition-none"
                style={{ transform: `scaleX(${index / deck.length})` }}
              />
            </div>
            <span
              className="text-small font-medium tabular-nums"
              aria-hidden="true"
            >
              {index}/{deck.length}
            </span>
          </>
        )}
      </header>
      <main className="flex min-h-0 flex-1 items-center justify-center overflow-auto px-5 py-8">
        {word ? (
          <div className="my-auto w-full max-w-lg space-y-4">
            <p className="text-small text-foreground-muted">단어 복습</p>
            <Flashcard
              word={word}
              flipped={flipped}
              onFlip={() => setFlipped((current) => !current)}
            />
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
