"use client";

import { useState } from "react";

const SAMPLE = {
  term: "ephemeral",
  pronunciation: "/ɪˈfem(ə)rəl/",
  meaning: "잠깐 동안의, 덧없는",
  note: "an ephemeral trend: 반짝 유행",
  tags: ["형용사", "토익"],
};

const face =
  "col-start-1 row-start-1 flex min-h-60 min-w-0 flex-col rounded-card border border-border bg-surface shadow-floating backface-hidden";

/**
 * 히어로 책상 위에 놓인 체험용 플래시카드.
 * 앱의 복습 화면과 같은 방식으로 클릭/Enter/Space 로 뒤집힌다.
 */
export function HeroFlashcard() {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative perspective-[1200px]">
        <div
          className={`grid transform-3d transition-transform duration-500 ease-paper motion-reduce:transition-none ${flipped ? "rotate-y-180" : ""}`}
        >
          {/* 앞면: 단어 + 발음 */}
          <div
            aria-hidden={flipped}
            className={`${face} items-center justify-center gap-2 px-6 text-center`}
          >
            <p className="font-display text-h2 font-semibold">{SAMPLE.term}</p>
            <p className="text-foreground-muted">{SAMPLE.pronunciation}</p>
          </div>

          {/* 뒷면: 인덱스 카드 괘선 위에 뜻과 필기 */}
          <div
            aria-hidden={!flipped}
            className={`${face} index-card-rules rotate-y-180 px-5 text-left`}
          >
            <p className="flex h-14 items-end pb-2 text-small font-medium text-foreground-muted">
              {SAMPLE.term}
            </p>
            <p className="font-display text-h4 leading-7 font-semibold">
              <span className="marker">{SAMPLE.meaning}</span>
            </p>
            <p className="text-small leading-7 text-foreground-muted">
              {SAMPLE.note}
            </p>
            <ul className="mt-auto flex gap-1.5 pt-2 pb-3.5">
              {SAMPLE.tags.map((tag) => (
                <li
                  key={tag}
                  className="inline-flex h-6 items-center rounded-control border border-border bg-surface px-2 text-caption text-foreground-muted"
                >
                  {tag}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFlipped((current) => !current)}
          aria-label={
            flipped
              ? `${SAMPLE.term} 카드 앞면 보기`
              : `${SAMPLE.term} 카드 뒤집어 뜻 보기`
          }
          className="absolute inset-0 z-10 cursor-pointer rounded-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring"
        />
      </div>

      <p
        aria-live="polite"
        className="text-center text-small text-foreground-subtle"
      >
        {flipped ? "다시 누르면 앞면으로" : "카드를 눌러 뒤집어 보세요"}
      </p>
    </div>
  );
}
