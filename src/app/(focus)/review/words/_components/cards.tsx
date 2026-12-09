import { useEffect, useEffectEvent, useState } from "react";
import type { ReviewWordCardDto } from "@/shared/schemas/reviews";
import { REVIEW_GRADES, type ReviewGrade } from "@/shared/utils/sm2";
import { useCompleteWordReviewMutation } from "@/app/(main)/review/_hooks/use-complete-word-review-mutation";
import { Button, toast } from "@/components/ui";
import { clearSelectedWords } from "@/features/review/review-store";
import { BackLink } from "./back-link";
import { Flashcard } from "./flashcard";
import { GRADE_LABELS, GradeButtons } from "./grade-buttons";

const EMPTY_RESULTS: Record<ReviewGrade, number> = {
  AGAIN: 0,
  HARD: 0,
  GOOD: 0,
  EASY: 0,
};

export function Cards({ deck }: { deck: ReviewWordCardDto[] }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState(EMPTY_RESULTS);
  const word = deck[index];
  const completeReview = useCompleteWordReviewMutation();
  function advance(grade: ReviewGrade) {
    // 연달아 넘겨도 단어마다 실패를 알릴 수 있도록 mutate 대신 mutateAsync 를 쓴다.
    completeReview
      .mutateAsync({ id: word.id, grade })
      .catch(() =>
        toast.error("복습 기록을 저장하지 못했어요", {
          description: word.term,
        }),
      );
    setResults((current) => ({ ...current, [grade]: current[grade] + 1 }));
    setFlipped(false);
    setIndex(index + 1);
    // 세션을 끝까지 마쳤을 때만 선택을 비운다. 도중에 나가면 선택을 남겨 다시 시작할 수 있게 한다.
    if (index + 1 === deck.length) clearSelectedWords();
  }

  // 뒷면이 보일 때 숫자키 1~4 로 평가한다.
  const onGradeKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (
      !word ||
      !flipped ||
      event.repeat ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey
    )
      return;

    const grade = REVIEW_GRADES[Number(event.key) - 1];
    if (!grade) return;

    event.preventDefault();
    advance(grade);
  });

  useEffect(() => {
    document.addEventListener("keydown", onGradeKeyDown);
    return () => document.removeEventListener("keydown", onGradeKeyDown);
  }, []);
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
            {flipped ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-small text-foreground-muted">
                    얼마나 잘 기억했나요?
                  </p>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setFlipped(false)}
                  >
                    앞면 보기
                  </Button>
                </div>
                <GradeButtons word={word} onGrade={advance} />
              </div>
            ) : (
              <Button className="w-full" onClick={() => setFlipped(true)}>
                뜻 보기
              </Button>
            )}
          </div>
        ) : (
          <section className="space-y-5 text-center">
            <h2 className="font-display text-h3 font-semibold">
              {deck.length
                ? `단어 ${deck.length}개 복습 완료`
                : "선택한 단어가 없어요"}
            </h2>
            {deck.length > 0 && (
              <p className="text-small text-foreground-muted">
                {REVIEW_GRADES.map(
                  (grade) => `${GRADE_LABELS[grade]} ${results[grade]}`,
                ).join(" · ")}
              </p>
            )}
            <BackLink />
          </section>
        )}
      </main>
    </>
  );
}
