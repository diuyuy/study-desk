import { Badge, type BadgeTone } from "@/components/ui";
import { cn } from "@/lib/cn";
import katex from "katex";
import "katex/dist/katex.min.css";
import { ChevronDown, FileText, Folder } from "lucide-react";

/*
 * 기능 소개에 쓰는 앱 화면 미니어처. 스크린샷 대신 실제 토큰으로 그려서
 * 다크 모드에서도 앱과 같은 색으로 보인다. 모두 장식이므로 상호작용은 없다.
 */

function StaticTag({ children }: { children: string }) {
  return (
    <span className="inline-flex h-6 items-center rounded-control border border-border bg-surface px-2 text-caption text-foreground-muted">
      {children}
    </span>
  );
}

const WORDS = [
  { term: "meticulous", meaning: "꼼꼼한, 세심한", tags: ["형용사", "토익"] },
  { term: "procrastinate", meaning: "미루다, 꾸물거리다", tags: ["동사"] },
  { term: "serendipity", meaning: "뜻밖의 행운", tags: ["명사", "에세이"] },
];

/** 단어: 살짝 어긋나게 겹쳐 놓은 인덱스 카드 더미 */
export function WordStack() {
  return (
    <div aria-hidden className="relative mx-auto h-80 w-full max-w-sm">
      {WORDS.map((word, i) => (
        <div
          key={word.term}
          className={cn(
            "index-card-rules absolute inset-x-0 flex h-48 flex-col rounded-card border border-border bg-surface px-5 shadow-lifted",
            i === 0 && "top-0 -rotate-2",
            i === 1 && "top-14 rotate-1 sm:translate-x-4",
            i === 2 && "top-28 -rotate-1 shadow-floating",
          )}
        >
          <p className="flex h-14 items-end pb-2 font-display text-h4 font-semibold">
            {word.term}
          </p>
          <p className="leading-7">{word.meaning}</p>
          <div className="mt-auto flex gap-1.5 pb-3.5">
            {word.tags.map((tag) => (
              <StaticTag key={tag}>{tag}</StaticTag>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export const DERIVATIVE_HTML = katex.renderToString(
  "f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}",
  { displayMode: true, throwOnError: false },
);

/** 노트: 폴더 트리 + Markdown 으로 쓴 노트 한 장 (수식은 서버에서 KaTeX 로 렌더링) */
export function NoteSheet() {
  return (
    <div
      aria-hidden
      className="flex overflow-hidden rounded-card border border-border bg-surface shadow-lifted"
    >
      <div className="hidden w-44 shrink-0 flex-col gap-1 border-r border-border bg-surface-sunken p-3 text-small sm:flex">
        <p className="flex items-center gap-1.5 px-1.5 py-1 text-foreground-muted">
          <ChevronDown className="size-3.5" />
          <Folder className="size-4" />
          수학
        </p>
        <p className="flex items-center gap-1.5 py-1 pr-1.5 pl-5 text-foreground-muted">
          <ChevronDown className="size-3.5" />
          <Folder className="size-4" />
          미적분
        </p>
        <p className="flex items-center gap-1.5 rounded-control bg-interactive-wash py-1 pr-1.5 pl-10 font-medium text-interactive">
          <FileText className="size-4 shrink-0" />
          미분의 정의
        </p>
        <p className="flex items-center gap-1.5 py-1 pr-1.5 pl-10 text-foreground-muted">
          <FileText className="size-4 shrink-0" />
          연쇄 법칙
        </p>
        <p className="flex items-center gap-1.5 px-1.5 py-1 text-foreground-muted">
          <ChevronDown className="size-3.5 -rotate-90" />
          <Folder className="size-4" />
          영어 독해
        </p>
      </div>

      <div className="min-w-0 flex-1 px-6 py-6">
        <p className="font-display text-h4 font-semibold">미분의 정의</p>
        <p className="mt-3 text-small text-foreground-muted">
          한 점에서의 순간 변화율. 평균 변화율에서 간격 h를 0으로 보낸 극한이다.
        </p>
        <div
          className="mt-2 overflow-x-auto text-foreground"
          dangerouslySetInnerHTML={{ __html: DERIVATIVE_HTML }}
        />
        <ul className="list-disc space-y-1 ps-5 text-small text-foreground-muted marker:text-interactive">
          <li>극한이 존재하면 그 점에서 미분 가능</li>
          <li>미분 가능하면 연속, 역은 성립하지 않음</li>
        </ul>
      </div>
    </div>
  );
}

const COLUMNS: { label: string; tone: BadgeTone; cards: string[] }[] = [
  { label: "Todo", tone: "todo", cards: ["단어 30개 복습", "통계 과제 제출"] },
  { label: "In Progress", tone: "progress", cards: ["미적분 3단원 정리"] },
  { label: "Complete", tone: "done", cards: ["영어 독해 지문 2개"] },
];

/** 할 일: 세 칸 칸반. 한 장은 옮기는 중인 것처럼 들려 있다 */
export function KanbanBoard() {
  return (
    <div aria-hidden className="grid gap-3 sm:grid-cols-3">
      {COLUMNS.map((column) => (
        <div
          key={column.label}
          className="flex flex-col gap-2 rounded-card bg-surface-sunken p-2.5"
        >
          <div className="flex items-center justify-between px-1 pb-1">
            <Badge tone={column.tone}>{column.label}</Badge>
            <span className="text-caption text-foreground-subtle tabular-nums">
              {column.cards.length}
            </span>
          </div>
          {column.cards.map((card) => {
            const lifted = card === "미적분 3단원 정리";
            const done = column.tone === "done";
            return (
              <div
                key={card}
                className={cn(
                  "rounded-card border border-border bg-surface px-3 py-2.5 text-small shadow-sheet",
                  lifted && "rotate-2 border-border-strong shadow-floating",
                  done && "text-foreground-subtle line-through",
                )}
              >
                {card}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
