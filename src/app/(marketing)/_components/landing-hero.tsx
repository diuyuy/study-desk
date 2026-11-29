import { Badge, buttonStyles, type BadgeTone } from "@/components/ui";
import { cn } from "@/lib/cn";
import { Check, FileText, Folder } from "lucide-react";
import { Nanum_Pen_Script } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { DERIVATIVE_HTML } from "./feature-visuals";
import { HeroFlashcard } from "./hero-flashcard";

/** 포스트잇 손글씨 전용. 한글 글리프는 unicode-range 조각으로 필요할 때 받는다. */
const penScript = Nanum_Pen_Script({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

/*
 * 히어로: 점 격자 책상 위에 공부 도구들이 흩어져 있고, 가운데에 헤드라인과 CTA.
 * - xl 이상: 사물이 가장자리에 놓이고 일부는 책상 밖으로 잘린다.
 * - xl 미만: 헤드라인을 가리지 않도록 플래시카드만 CTA 아래에 둔다.
 * 사물들은 처음 열릴 때 한 번, 순서대로 책상 위에 놓인다 (animate-settle).
 */

const HERO_TODOS: { text: string; tone: BadgeTone; label: string }[] = [
  { text: "단어 30개 복습", tone: "progress", label: "In Progress" },
  { text: "통계 과제 제출", tone: "todo", label: "Todo" },
];

/** 처음 열릴 때 사물이 놓이는 순서 */
function settle(order: number) {
  return { animationDelay: `${120 + order * 90}ms` };
}

/** 폴더 탭이 달린 카드 (할 일, 노트) */
function FolderCard({
  title,
  className,
  order,
  children,
}: {
  title: string;
  className?: string;
  order: number;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden
      style={settle(order)}
      className={cn("absolute hidden w-84 animate-settle xl:block", className)}
    >
      <div className="h-5 w-28 rounded-t-card border border-b-0 border-border bg-surface-sunken" />
      <div className="flex flex-col gap-3 rounded-card rounded-tl-none border border-border bg-surface-sunken p-3 pb-16 shadow-lifted">
        <p className="px-1 pt-1 font-display text-lead font-semibold">
          {title}
        </p>
        {children}
      </div>
    </div>
  );
}

function StickyNote() {
  return (
    <div
      aria-hidden
      style={settle(0)}
      className="absolute top-14 -left-4 hidden animate-settle xl:block"
    >
      <div
        className={cn(
          penScript.className,
          "relative h-60 w-64 -rotate-6 bg-highlighter px-7 pt-9 text-[1.75rem] leading-[1.15] text-ink shadow-lifted",
        )}
      >
        {/* 압정 */}
        <span className="absolute top-2 left-1/2 size-3.5 -translate-x-1/2 rounded-full bg-red-pencil shadow-sheet" />
        오늘은 단어 30개,
        <br />
        미분 정의 한 번 더
        <br />
        보고 자기!
      </div>
      {/* 체크 타일 */}
      <div className="absolute -bottom-10 left-12 flex size-20 rotate-3 items-center justify-center rounded-dialog border border-border bg-surface shadow-floating">
        <span className="flex size-10 items-center justify-center rounded-control bg-interactive text-primary-foreground">
          <Check className="size-6" strokeWidth={3} />
        </span>
      </div>
    </div>
  );
}

/** 가운데 로고 타일: 비스듬히 쌓인 카드 두 장 */
function DeskMark() {
  return (
    <div
      aria-hidden
      style={settle(1)}
      className="relative flex size-20 animate-settle items-center justify-center rounded-dialog border border-border bg-surface shadow-floating"
    >
      <span className="absolute h-8 w-11 -translate-x-1 -translate-y-1 -rotate-6 rounded-[3px] bg-highlighter" />
      <span className="index-card-rules absolute h-8 w-11 translate-x-1 translate-y-1.5 rotate-3 rounded-[3px] border border-border bg-surface shadow-sheet [--rule-gap:0.5rem] [background-position:0_0.55rem,0_0.55rem]" />
    </div>
  );
}

export function LandingHero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative mx-2 overflow-hidden rounded-[1.75rem] border border-border bg-surface-sunken/50 bg-[radial-gradient(var(--border-strong)_1px,transparent_1.5px)] bg-size-[22px_22px] sm:mx-4"
    >
      <StickyNote />

      <FolderCard
        title="오늘 할 일"
        order={3}
        className="-bottom-14 left-10 -rotate-2"
      >
        <div className="flex flex-col gap-2">
          {HERO_TODOS.map((todo) => (
            <div
              key={todo.text}
              className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface px-3 py-2.5 text-small shadow-sheet"
            >
              {todo.text}
              <Badge tone={todo.tone}>{todo.label}</Badge>
            </div>
          ))}
        </div>
      </FolderCard>

      <FolderCard
        title="노트"
        order={4}
        className="right-12 -bottom-16 rotate-3"
      >
        <div className="rounded-card border border-border bg-surface px-4 py-3 shadow-sheet">
          <p className="flex items-center gap-1.5 text-caption text-foreground-subtle">
            <Folder className="size-3.5" />
            수학 / 미적분
          </p>
          <p className="mt-1 flex items-center gap-1.5 font-display font-semibold">
            <FileText className="size-4 text-interactive" />
            미분의 정의
          </p>
          <div
            className="text-small [&_.katex-display]:my-2"
            dangerouslySetInnerHTML={{ __html: DERIVATIVE_HTML }}
          />
        </div>
      </FolderCard>

      <div className="relative flex flex-col items-center px-4 pt-16 pb-14 text-center sm:pt-20 xl:min-h-[46rem] xl:pt-28 xl:pb-60">
        <DeskMark />

        <h1
          id="hero-title"
          className="mt-8 font-display text-h1 font-semibold md:text-display"
        >
          공부에 필요한 것들을
          <br />한 책상 위에
        </h1>
        <p className="mt-5 max-w-md text-lead text-foreground-muted">
          단어 복습, 노트, 할 일을 한곳에서 관리하세요.
        </p>
        <Link
          href="/words"
          className={buttonStyles({ size: "lg", className: "mt-8" })}
        >
          시작하기
        </Link>

        {/* xl 미만에서는 CTA 아래, xl 이상에서는 오른쪽 위 가장자리에 놓인다 */}
        <div
          style={settle(2)}
          className="mt-14 w-full max-w-72 rotate-2 animate-settle xl:absolute xl:top-16 xl:-right-6 xl:mt-0 xl:w-80 xl:max-w-none xl:rotate-6"
        >
          <HeroFlashcard />
        </div>
      </div>
    </section>
  );
}
