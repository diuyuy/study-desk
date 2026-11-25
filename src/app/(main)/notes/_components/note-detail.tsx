import { ArrowLeft } from "lucide-react";
import type { Ref } from "react";
import type { StudyNote } from "../mock-notes";

export function NoteDetail({
  note,
  path,
  reading,
  titleRef,
  onBack,
}: {
  note: StudyNote;
  path: string[];
  reading: boolean;
  titleRef: Ref<HTMLHeadingElement>;
  onBack: () => void;
}) {
  return (
    <section
      aria-labelledby="note-title"
      className={`h-full min-w-0 flex-1 overflow-y-auto bg-surface md:block ${reading ? "block" : "hidden"}`}
    >
      <div className="mx-auto max-w-3xl px-5 py-5 md:px-8 md:py-8 lg:px-12">
        <button
          type="button"
          className="mb-5 flex items-center gap-2 text-small text-interactive md:hidden"
          onClick={onBack}
        >
          <ArrowLeft aria-hidden className="size-4" />
          노트 목록
        </button>
        <header className="border-b border-border pb-6">
          <p className="mb-5 text-small text-foreground-muted">
            {["노트", ...path].join(" › ")}
          </p>
          <h2
            id="note-title"
            ref={titleRef}
            tabIndex={-1}
            className="font-display text-h3 font-semibold tracking-tight md:text-h2"
          >
            {note.title}
          </h2>
          <p className="mt-2 text-caption text-foreground-muted">
            {note.updated} 수정
          </p>
        </header>
        <article className="py-7 leading-8">
          <h3 className="mb-3 font-display text-h4 font-semibold">
            {note.heading}
          </h3>
          <p>{note.paragraph}</p>
          {note.formula && (
            <div className="my-7 flex items-center justify-center gap-2 border-y border-border bg-background px-2 py-5 font-serif text-lead italic sm:text-h3">
              <span>{note.formula.left} =</span>
              <span className="flex flex-col items-center leading-tight">
                <span>lim</span>
                <sub className="text-small">h → 0</sub>
              </span>
              <span className="inline-flex flex-col items-stretch text-center leading-snug">
                <span className="border-b border-current px-1">
                  {note.formula.numerator}
                </span>
                <span>{note.formula.denominator}</span>
              </span>
            </div>
          )}
          <h3 className="mb-3 mt-7 font-display text-lead font-semibold">
            {note.example}
          </h3>
          <ol className="list-decimal space-y-2 ps-6 marker:text-interactive">
            {note.steps.map((step) => (
              <li className="ps-1" key={step}>
                {step}
              </li>
            ))}
          </ol>
        </article>
      </div>
    </section>
  );
}
