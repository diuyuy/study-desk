import { buttonStyles } from "@/components/ui";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  KanbanBoard,
  NoteSheet,
  WordStack,
} from "./_components/feature-visuals";
import { HeroFlashcard } from "./_components/hero-flashcard";

export const metadata: Metadata = {
  title: "Study Desk",
  description:
    "단어는 플래시카드로, 노트는 Markdown과 수식으로, 할 일은 칸반 보드로 관리하는 학습 노트 앱",
};

const container = "mx-auto w-full max-w-6xl px-4 sm:px-6";

function StartLink({ size = "lg" }: { size?: "md" | "lg" }) {
  return (
    <Link href="/words" className={buttonStyles({ size })}>
      시작하기
    </Link>
  );
}

function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className={`${container} flex h-16 items-center justify-between`}>
        <Link
          href="/"
          className="rounded-control font-display text-h4 font-semibold tracking-tight"
        >
          Study Desk
        </Link>
        <nav aria-label="계정" className="flex items-center gap-1 sm:gap-2">
          <Link href="/sign-in" className={buttonStyles({ variant: "ghost" })}>
            로그인
          </Link>
          <StartLink size="md" />
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section
      className={`${container} grid items-center gap-14 py-16 md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] md:gap-16 md:py-24`}
    >
      <div className="flex max-w-xl flex-col gap-6">
        <h1 className="font-display text-h1 font-semibold md:text-display">
          공부에 필요한 것들을 한 책상 위에
        </h1>
        <p className="text-lead text-foreground-muted">
          단어는 플래시카드로 외우고, 노트는 Markdown과 수식으로 정리하고, 할
          일은 칸반 보드에서 옮기세요.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <StartLink />
          <Link
            href="/sign-in"
            className={buttonStyles({ variant: "secondary", size: "lg" })}
          >
            로그인
          </Link>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md md:mx-0">
        <HeroFlashcard />
      </div>
    </section>
  );
}

function FeatureSpread({
  id,
  title,
  reverse = false,
  visual,
  children,
}: {
  id: string;
  title: string;
  reverse?: boolean;
  visual: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid items-center gap-10 md:grid-cols-2 md:gap-16"
    >
      <div
        className={`flex max-w-md flex-col gap-4 ${reverse ? "md:order-2" : ""}`}
      >
        <h2 id={id} className="font-display text-h3 font-semibold md:text-h2">
          {title}
        </h2>
        <div className="flex flex-col gap-3 text-foreground-muted">
          {children}
        </div>
      </div>
      <div className={reverse ? "md:order-1" : ""}>{visual}</div>
    </section>
  );
}

function Features() {
  return (
    <div
      className={`${container} flex flex-col gap-24 py-20 md:gap-32 md:py-28`}
    >
      <FeatureSpread
        id="feature-words"
        title="단어는 카드로 외우기"
        visual={<WordStack />}
      >
        <p>
          단어와 발음, 뜻, 필기를 카드 한 장에 적어 두세요. 복습할 때는 앞면의
          단어만 보고 뜻을 떠올린 뒤 카드를 뒤집어 확인합니다.
        </p>
        <p>태그를 붙여 두면 교재나 시험 범위별로 골라서 복습할 수 있어요.</p>
      </FeatureSpread>

      <FeatureSpread
        id="feature-notes"
        title="노트는 Markdown과 수식으로"
        reverse
        visual={<NoteSheet />}
      >
        <p>
          <code className="rounded-control bg-surface-sunken px-1.5 py-0.5 text-foreground">
            #
          </code>
          으로 제목을,{" "}
          <code className="rounded-control bg-surface-sunken px-1.5 py-0.5 text-foreground">
            $
          </code>
          로 수식을 바로 입력할 수 있어요.
        </p>
        <p>폴더 안에 폴더를 원하는 만큼 만들어 과목별로 정리하세요.</p>
      </FeatureSpread>

      <FeatureSpread
        id="feature-todos"
        title="할 일은 보드에서 옮기기"
        visual={<KanbanBoard />}
      >
        <p>
          Todo, In Progress, Complete 세 칸 사이로 카드를 끌어 옮기세요. 지금
          무엇을 하고 있는지 한눈에 보입니다.
        </p>
      </FeatureSpread>
    </div>
  );
}

const REVIEW_STEPS = [
  {
    title: "적어 두기",
    body: "공부하다 만난 단어와 정리한 노트가 책상에 차곡차곡 쌓여요.",
  },
  {
    title: "카드로 복습하기",
    body: "복습할 단어를 골라 플래시카드로 넘기며 뜻을 떠올려요.",
  },
  {
    title: "오래된 노트부터 다시 보기",
    body: "마지막으로 복습한 날이 오래된 노트부터 보여 드려요.",
  },
];

function ReviewFlow() {
  return (
    <section
      aria-labelledby="review-flow"
      className="border-y border-border bg-surface"
    >
      <div className={`${container} py-20 md:py-24`}>
        <div className="flex max-w-xl flex-col gap-4">
          <h2
            id="review-flow"
            className="font-display text-h3 font-semibold md:text-h2"
          >
            잊기 전에 다시 꺼내 보기
          </h2>
          <p className="text-foreground-muted">
            적어 두기만 하면 잊어버리기 쉬워요. Study Desk는 적은 것을 다시 보는
            순서까지 챙깁니다.
          </p>
        </div>

        <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {REVIEW_STEPS.map((step, i) => (
            <li
              key={step.title}
              className="flex flex-col gap-3 border-t-2 border-rule pt-5 dark:border-border-strong"
            >
              <span className="font-display text-h2 font-semibold text-interactive tabular-nums">
                {i + 1}
              </span>
              <h3 className="font-display text-h4 font-semibold">
                {step.title}
              </h3>
              <p className="max-w-xs text-foreground-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section
      aria-labelledby="closing"
      className={`${container} flex flex-col items-start gap-6 py-20 md:flex-row md:items-center md:justify-between md:py-28`}
    >
      <div className="flex flex-col gap-3">
        <h2
          id="closing"
          className="font-display text-h3 font-semibold md:text-h2"
        >
          빈 책상에서 시작하세요
        </h2>
        <p className="text-foreground-muted">
          계정을 만들면 바로 첫 단어를 적을 수 있어요.
        </p>
      </div>
      <StartLink />
    </section>
  );
}

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Features />
        <ReviewFlow />
        <Closing />
      </main>
      <footer className="border-t border-border">
        <p className={`${container} py-6 text-small text-foreground-subtle`}>
          © Study Desk
        </p>
      </footer>
    </>
  );
}
