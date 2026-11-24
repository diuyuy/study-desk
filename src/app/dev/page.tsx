import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Textarea,
} from "@/components/ui";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { FlashcardDemo } from "./_components/flashcard-demo";
import {
  ModalDemo,
  SelectDemo,
  SkeletonDemo,
  TagFilterDemo,
  ToastDemo,
} from "./_components/interactive-demos";
import { ThemeToggle } from "./_components/theme-toggle";

export const metadata: Metadata = {
  title: "디자인 시스템 | Study Desk",
};

const palette = [
  { name: "Paper", token: "--paper", note: "책상 위 종이, 앱 배경" },
  { name: "Ink", token: "--ink", note: "본문, 주요 버튼" },
  { name: "Pen", token: "--pen", note: "링크, 포커스" },
  { name: "Rule", token: "--rule", note: "테두리, 괘선" },
  { name: "Highlighter", token: "--highlighter", note: "선택, 강조" },
  { name: "Red pencil", token: "--red-pencil", note: "삭제, 오류" },
  { name: "Leaf", token: "--leaf", note: "완료" },
];

const typeScale = [
  {
    cls: "font-display text-display font-semibold",
    label: "Display 60",
    sample: "오늘의 복습",
  },
  {
    cls: "font-display text-h1 font-semibold",
    label: "H1 48",
    sample: "단어장",
  },
  {
    cls: "font-display text-h2 font-semibold",
    label: "H2 36",
    sample: "선형대수 노트",
  },
  {
    cls: "font-display text-h3 font-semibold",
    label: "H3 24",
    sample: "고유값과 고유벡터",
  },
  {
    cls: "font-display text-h4 font-semibold",
    label: "H4 21",
    sample: "이번 주 할 일",
  },
  {
    cls: "text-lead",
    label: "Lead 18",
    sample: "카드를 뒤집어 뜻을 확인하고, 외운 단어는 넘겨요.",
  },
  {
    cls: "text-body",
    label: "Body 16",
    sample:
      "행렬 A에 대해 Av = λv를 만족하는 0이 아닌 벡터 v를 고유벡터라 한다.",
  },
  { cls: "text-small", label: "Small 14", sample: "3일 전에 수정함" },
  {
    cls: "text-caption",
    label: "Caption 12",
    sample: "필기는 선택 사항이에요",
  },
];

const board = [
  {
    status: "할 일",
    tone: "todo" as const,
    items: ["토익 Part 5 오답 정리", "3장 연습문제 풀기"],
  },
  {
    status: "진행 중",
    tone: "progress" as const,
    items: ["선형대수 노트 정리"],
  },
  {
    status: "완료",
    tone: "done" as const,
    items: ["단어 30개 복습", "강의 4강 듣기"],
  },
];

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-6 border-t border-border pt-10"
    >
      <div className="flex max-w-measure flex-col gap-1">
        <h2 id={id} className="text-h3 font-semibold">
          {title}
        </h2>
        {description && <p className="text-foreground-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export default function DevPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-14 px-4 py-10 sm:px-8 sm:py-16">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <p className="font-display text-h4 font-semibold">Study Desk</p>
        <ThemeToggle />
      </header>

      {/* Hero: 이 앱의 가장 대표적인 장면 — 플래시카드 */}
      <section className="grid items-center gap-10 lg:grid-cols-[1fr_1.25fr] *:min-w-0">
        <div className="flex flex-col gap-4">
          <h1 className="text-h2 font-semibold sm:text-h1">
            종이 위에서 공부하던 감각 그대로
          </h1>
          <p className="max-w-measure text-lead text-foreground-muted">
            인덱스 카드, 만년필 잉크, 형광펜. 화면의 모든 요소는 책상 위
            도구에서 가져왔어요. 형광펜 노랑은 지금 선택되었거나 꼭 기억할
            것에만 칠합니다.
          </p>
        </div>
        <FlashcardDemo />
      </section>

      <Section
        id="colors"
        title="색상"
        description="모두 CSS 변수로 선언되어 있고, 밤 테마에서는 역할별 색이 바뀌어요."
      >
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {palette.map((c) => (
            <li key={c.token} className="flex flex-col gap-2">
              <span
                className="h-16 rounded-card border border-border"
                style={{ background: `var(${c.token})` }}
              />
              <span className="text-small font-medium">{c.name}</span>
              <span className="text-caption text-foreground-muted">
                {c.note}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="type"
        title="타이포그래피"
        description="제목은 함렛(Hahmlet), 본문은 IBM Plex Sans KR, 코드는 JetBrains Mono."
      >
        <ul className="flex flex-col divide-y divide-border">
          {typeScale.map((t) => (
            <li
              key={t.label}
              className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:items-baseline sm:gap-6"
            >
              <span className="text-caption text-foreground-subtle">
                {t.label}
              </span>
              <span className={t.cls}>{t.sample}</span>
            </li>
          ))}
        </ul>
        <p className="max-w-measure">
          노트에서 중요한 문장은 <span className="marker">형광펜으로 표시</span>
          해요. 코드는{" "}
          <code className="rounded-control bg-surface-sunken px-1.5 py-0.5">
            np.linalg.eig(A)
          </code>
          처럼 보여요.
        </p>
      </Section>

      <Section id="buttons" title="버튼">
        <div className="flex flex-wrap items-center gap-3">
          <Button>노트 저장</Button>
          <Button variant="secondary">폴더 만들기</Button>
          <Button variant="ghost">취소</Button>
          <Button variant="danger">삭제</Button>
          <Button loading>저장 중</Button>
          <Button disabled>비활성</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">작게</Button>
          <Button size="md">보통</Button>
          <Button size="lg">크게</Button>
          <Button size="icon" variant="secondary" aria-label="단어 추가">
            <svg
              aria-hidden
              viewBox="0 0 16 16"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
            >
              <path d="M8 3v10M3 8h10" />
            </svg>
          </Button>
        </div>
      </Section>

      <Section id="forms" title="입력">
        <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
          <Field htmlFor="dev-term" label="단어 또는 숙어">
            <Input id="dev-term" placeholder="take for granted" />
          </Field>
          <Field
            htmlFor="dev-pron"
            label="발음"
            optional
            hint="IPA 기호 그대로 붙여넣어도 돼요."
          >
            <Input
              id="dev-pron"
              placeholder="/ˈɡræntɪd/"
              aria-describedby="dev-pron-message"
            />
          </Field>
          <Field
            htmlFor="dev-meaning"
            label="뜻"
            error="뜻을 입력해야 단어를 저장할 수 있어요."
            className="sm:col-span-2"
          >
            <Input
              id="dev-meaning"
              invalid
              aria-describedby="dev-meaning-message"
            />
          </Field>
          <Field
            htmlFor="dev-memo"
            label="필기"
            optional
            className="sm:col-span-2"
          >
            <Textarea
              id="dev-memo"
              placeholder="예문, 헷갈렸던 점, 비슷한 단어"
            />
          </Field>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-small text-foreground-muted">
            태그로 거르기
          </span>
          <TagFilterDemo />
        </div>
      </Section>

      <Section
        id="select"
        title="셀렉트"
        description="방향키·Enter·Esc 로 조작하고, 글자를 입력하면 해당 항목으로 이동해요. 모달 안에서도 잘리지 않아요."
      >
        <SelectDemo />
      </Section>

      <Section
        id="cards"
        title="카드"
        description="종이(sheet), 책상 면(sunken), 인덱스 카드(index) 세 가지."
      >
        <div className="grid gap-5 md:grid-cols-3">
          <Card interactive>
            <CardHeader>
              <CardTitle>선형대수 3장</CardTitle>
              <CardDescription>수학 / 선형대수</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="line-clamp-3 text-small text-foreground-muted">
                행렬 A의 특성방정식 det(A − λI) = 0 의 해가 고유값이다. 대각화
                가능 조건은 고유벡터가 기저를 이루는 것.
              </p>
            </CardContent>
          </Card>

          <Card variant="index">
            <CardHeader className="h-14 justify-center pt-0">
              <CardTitle className="text-lead">meticulous</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              <p className="text-small text-foreground-muted">/məˈtɪkjələs/</p>
              <p>꼼꼼한, 세심한</p>
            </CardContent>
            <CardFooter className="border-0">
              <Badge>비즈니스</Badge>
              <Badge>토익</Badge>
            </CardFooter>
          </Card>

          <Card variant="sunken">
            <CardHeader>
              <CardTitle>오늘 복습할 단어</CardTitle>
              <CardDescription>
                어제 &lsquo;다시 볼게요&rsquo;를 누른 단어들이에요.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="font-display text-h2 font-semibold">12개</p>
            </CardContent>
            <CardFooter className="border-border-strong">
              <Button size="sm">복습 시작</Button>
            </CardFooter>
          </Card>
        </div>
      </Section>

      <Section
        id="skeleton"
        title="스켈레톤"
        description="불러오는 동안 실제 콘텐츠와 같은 자리를 잡아 둬요. 감싸는 영역에 aria-busy 를 지정해요."
      >
        <SkeletonDemo />
      </Section>

      <Section
        id="board"
        title="할 일 보드"
        description="상태 색은 회색(할 일), 형광펜(진행 중), 초록(완료)."
      >
        <div className="grid gap-4 md:grid-cols-3">
          {board.map((col) => (
            <Card key={col.status} variant="sunken" className="gap-3 p-3">
              <div className="flex items-center justify-between px-1">
                <Badge tone={col.tone}>{col.status}</Badge>
                <span className="text-caption text-foreground-subtle">
                  {col.items.length}
                </span>
              </div>
              {col.items.map((item) => (
                <Card key={item} className="px-4 py-3">
                  <p
                    className={
                      col.tone === "done"
                        ? "text-small text-foreground-subtle line-through"
                        : "text-small"
                    }
                  >
                    {item}
                  </p>
                </Card>
              ))}
            </Card>
          ))}
        </div>
      </Section>

      <Section
        id="modal"
        title="모달"
        description="Esc, 바깥 클릭, 닫기 버튼으로 닫혀요. 포커스는 모달 안에 머물러요."
      >
        <ModalDemo />
      </Section>

      <Section
        id="toast"
        title="토스트"
        description="최대 3개까지 쌓이고, 마우스를 올리거나 포커스하면 자동 닫힘이 멈춰요. 오류는 6초, 나머지는 4초 뒤에 닫혀요."
      >
        <ToastDemo />
      </Section>
    </div>
  );
}
