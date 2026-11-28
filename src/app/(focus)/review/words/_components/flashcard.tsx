import type { Word } from "@/app/(main)/words/_components/mock-words";

export function Flashcard({ word, flipped, onFlip }: {
  word: Word;
  flipped: boolean;
  onFlip: () => void;
}) {
  const face = "col-start-1 row-start-1 flex min-h-64 min-w-0 flex-col items-center justify-center gap-3 rounded-card border border-border bg-surface px-6 py-12 text-center wrap-anywhere shadow-lifted backface-hidden sm:min-h-72";

  return (
    <section className="relative perspective-[1000px]">
      <div
        key={word.id}
        aria-live="polite"
        aria-atomic="true"
        className={`grid transform-3d transition-transform duration-500 ease-in-out motion-reduce:transition-none ${flipped ? "rotate-y-180" : ""}`}
      >
        <div aria-hidden={flipped} className={face}>
          <h2 className="font-display text-h2 font-semibold sm:text-h1">{word.term}</h2>
          {word.pronunciation && <p className="text-foreground-muted">{word.pronunciation}</p>}
        </div>
        <div aria-hidden={!flipped} className={`${face} index-card-rules rotate-y-180`}>
          <h2 className="text-small font-medium text-foreground-muted">{word.term}</h2>
          <p className="font-display text-h3 font-semibold">{word.meaning}</p>
          {word.note && (
            <p className="whitespace-pre-line text-small text-foreground-muted">{word.note}</p>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onFlip}
        aria-label={`${word.term} 카드 ${flipped ? "앞면 보기" : "뜻 보기"}`}
        className="absolute inset-0 z-10 cursor-pointer rounded-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-interactive"
      />
    </section>
  );
}
