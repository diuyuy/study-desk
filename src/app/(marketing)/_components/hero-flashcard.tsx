"use client";

import { useState } from "react";

const SAMPLE = {
  term: "ephemeral",
  pronunciation: "/ɪˈfem(ə)rəl/",
  meaning: "잠깐 동안의, 덧없는",
  note: "an ephemeral trend: 반짝 유행\nephemeral storage: 재시작하면 사라지는 저장소",
  tags: ["형용사", "토익"],
};

const face =
  "col-start-1 row-start-1 flex min-h-72 min-w-0 flex-col rounded-card border border-border bg-surface shadow-floating backface-hidden sm:min-h-80";

/**
 * 히어로의 체험용 플래시카드. 앱의 복습 화면과 같은 방식으로 클릭/Enter/Space 로 뒤집힌다.
 * 뒤에 한 장을 비스듬히 깔아 책상 위 카드 더미처럼 보이게 한다.
 */
export function HeroFlashcard() {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative perspective-[1200px]">
        {/* 더미 아래쪽 카드 (장식) */}
        <div
          aria-hidden
          className="index-card-rules absolute inset-0 translate-x-3 translate-y-2 rotate-3 rounded-card border border-border bg-surface shadow-lifted"
        />

        <div
          className={`relative grid transform-3d transition-transform duration-500 ease-paper motion-reduce:transition-none ${flipped ? "rotate-y-180" : ""}`}
        >
          {/* 앞면: 단어 + 발음 */}
          <div
            aria-hidden={flipped}
            className={`${face} items-center justify-center gap-3 px-6 text-center`}
          >
            <p className="font-display text-h1 font-semibold sm:text-display">
              {SAMPLE.term}
            </p>
            <p className="text-lead text-foreground-muted">
              {SAMPLE.pronunciation}
            </p>
          </div>

          {/* 뒷면: 인덱스 카드 괘선 위에 뜻과 필기 */}
          <div
            aria-hidden={!flipped}
            className={`${face} index-card-rules rotate-y-180 px-6`}
          >
            <p className="flex h-14 items-end pb-2 text-small font-medium text-foreground-muted">
              {SAMPLE.term}
            </p>
            <p className="font-display text-h3 leading-7 font-semibold">
              <span className="marker">{SAMPLE.meaning}</span>
            </p>
            <p className="whitespace-pre-line text-small leading-7 text-foreground-muted">
              {SAMPLE.note}
            </p>
            <ul className="mt-auto flex gap-1.5 pt-3 pb-4">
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
        {flipped
          ? "다시 누르면 앞면으로 돌아가요"
          : "카드를 눌러 뜻을 확인해 보세요"}
      </p>
    </div>
  );
}
