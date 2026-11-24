"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Field,
  Input,
  Modal,
  Select,
  Skeleton,
  SkeletonText,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  Tag,
  Textarea,
  toast,
  type BadgeTone,
} from "@/components/ui";

const tags = ["토익", "비즈니스", "숙어", "IT 기사"];

export function TagFilterDemo() {
  const [selected, setSelected] = useState<string[]>(["숙어"]);

  const toggle = (tag: string) =>
    setSelected((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );

  return (
    <div className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <Tag key={tag} selected={selected.includes(tag)} onClick={() => toggle(tag)}>
          {tag}
        </Tag>
      ))}
    </div>
  );
}

export function ModalDemo() {
  const [addOpen, setAddOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => setAddOpen(true)}>단어 추가</Button>
      <Button variant="secondary" onClick={() => setDeleteOpen(true)}>
        삭제 확인 모달
      </Button>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="단어 추가"
        description="뜻까지만 적어도 바로 복습할 수 있어요."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAddOpen(false)}>
              취소
            </Button>
            <Button onClick={() => setAddOpen(false)}>단어 추가</Button>
          </>
        }
      >
        <form className="flex flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
          <Field htmlFor="modal-term" label="단어 또는 숙어">
            <Input id="modal-term" placeholder="take for granted" autoFocus />
          </Field>
          <Field htmlFor="modal-pron" label="발음" optional>
            <Input id="modal-pron" placeholder="/ˈɡræntɪd/" />
          </Field>
          <Field htmlFor="modal-meaning" label="뜻">
            <Input id="modal-meaning" placeholder="~을 당연하게 여기다" />
          </Field>
          <Field htmlFor="modal-folder" label="단어장">
            <Select defaultValue="toeic" name="folder">
              <SelectTrigger id="modal-folder">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="toeic">토익 필수 어휘</SelectItem>
                <SelectItem value="business">비즈니스 영어</SelectItem>
                <SelectItem value="idiom">자주 쓰는 숙어</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field htmlFor="modal-memo" label="필기" optional>
            <Textarea id="modal-memo" rows={3} placeholder="예문이나 헷갈리는 점" />
          </Field>
        </form>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        size="sm"
        title="단어를 삭제할까요?"
        description="‘meticulous’와 필기가 함께 삭제되며 되돌릴 수 없어요."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              취소
            </Button>
            <Button variant="danger" onClick={() => setDeleteOpen(false)}>
              삭제
            </Button>
          </>
        }
      />
    </div>
  );
}

const statuses: { value: string; label: string; tone: BadgeTone }[] = [
  { value: "todo", label: "할 일", tone: "todo" },
  { value: "progress", label: "진행 중", tone: "progress" },
  { value: "done", label: "완료", tone: "done" },
];

const subjects = [
  "국어", "영어", "수학", "물리", "화학", "생명과학", "지구과학",
  "한국사", "세계사", "경제", "정치와 법", "사회문화", "윤리와 사상", "정보",
];

export function SelectDemo() {
  const [status, setStatus] = useState("progress");
  const [reviewInterval, setReviewInterval] = useState("");
  const current = statuses.find((s) => s.value === status);

  return (
    <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
      <Field
        htmlFor="select-status"
        label="상태"
        hint={
          <span className="inline-flex items-center gap-1.5">
            현재 값 <code>{status}</code>
            {current && <Badge tone={current.tone}>{current.label}</Badge>}
          </span>
        }
      >
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger id="select-status" aria-describedby="select-status-message">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {statuses.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field htmlFor="select-folder" label="폴더" hint="그룹과 구분선, 비활성 항목">
        <Select>
          <SelectTrigger id="select-folder" aria-describedby="select-folder-message">
            <SelectValue placeholder="폴더 선택" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>수학</SelectLabel>
              <SelectItem value="linear-algebra">선형대수</SelectItem>
              <SelectItem value="calculus">미적분</SelectItem>
            </SelectGroup>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>영어</SelectLabel>
              <SelectItem value="toeic">토익</SelectItem>
              <SelectItem value="business">비즈니스</SelectItem>
              <SelectItem value="archived" disabled>
                지난 학기 (보관됨)
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>

      <Field
        htmlFor="select-subject"
        label="과목"
        optional
        hint="항목이 많으면 스크롤돼요. 닫힌 상태에서 글자를 입력해 보세요."
      >
        <Select>
          <SelectTrigger id="select-subject" aria-describedby="select-subject-message">
            <SelectValue placeholder="과목 선택" />
          </SelectTrigger>
          <SelectContent>
            {subjects.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field
        htmlFor="select-interval"
        label="복습 주기"
        error={reviewInterval ? undefined : "복습 주기를 선택해야 저장할 수 있어요."}
      >
        <Select value={reviewInterval} onValueChange={setReviewInterval} invalid={!reviewInterval}>
          <SelectTrigger id="select-interval" aria-describedby="select-interval-message">
            <SelectValue placeholder="주기 선택" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">매일</SelectItem>
            <SelectItem value="3">3일마다</SelectItem>
            <SelectItem value="7">일주일마다</SelectItem>
          </SelectContent>
        </Select>
      </Field>

      <Field htmlFor="select-disabled" label="비활성">
        <Select defaultValue="toeic" disabled>
          <SelectTrigger id="select-disabled">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="toeic">토익</SelectItem>
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}

function wait(ms: number, fail = false) {
  return new Promise<void>((resolve, reject) =>
    setTimeout(() => (fail ? reject(new Error("network")) : resolve()), ms),
  );
}

export function ToastDemo() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={() => toast("노트를 저장했어요")}>
        기본
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast.success("단어 30개를 복습했어요", {
            description: "‘다시 볼게요’를 누른 12개는 내일 다시 나와요.",
          })
        }
      >
        성공
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast.error("노트를 저장하지 못했어요", {
            description: "인터넷 연결을 확인해 주세요.",
            action: { label: "다시 시도", onClick: () => toast("다시 저장하는 중…") },
          })
        }
      >
        오류 + 액션
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast("할 일을 삭제했어요", {
            action: { label: "되돌리기", onClick: () => toast.success("되돌렸어요") },
          })
        }
      >
        되돌리기
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast
            .promise(wait(1500, Math.random() < 0.3), {
              loading: "단어장을 동기화하는 중…",
              success: "동기화를 마쳤어요",
              error: "동기화하지 못했어요",
            })
            .catch(() => {})
        }
      >
        Promise
      </Button>
      <Button variant="ghost" onClick={() => toast.dismiss()}>
        모두 닫기
      </Button>
    </div>
  );
}

export function SkeletonDemo() {
  const [loading, setLoading] = useState(true);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button variant="secondary" size="sm" onClick={() => setLoading((v) => !v)}>
          {loading ? "불러오기 완료" : "다시 불러오기"}
        </Button>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {/* 노트 카드 */}
        <Card aria-busy={loading}>
          {loading ? (
            <>
              <CardHeader>
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </CardHeader>
              <CardContent>
                <SkeletonText lines={3} />
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader>
                <CardTitle>선형대수 3장</CardTitle>
                <CardDescription>수학 / 선형대수</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="line-clamp-3 text-small text-foreground-muted">
                  행렬 A의 특성방정식 det(A − λI) = 0 의 해가 고유값이다. 대각화 가능
                  조건은 고유벡터가 기저를 이루는 것.
                </p>
              </CardContent>
            </>
          )}
        </Card>

        {/* 목록 */}
        <Card aria-busy={loading} className="md:col-span-2">
          <ul className="flex flex-col divide-y divide-border">
            {["meticulous", "take for granted", "ubiquitous"].map((word) => (
              <li key={word} className="flex items-center gap-3 px-5 py-3">
                {loading ? (
                  <>
                    <Skeleton className="size-9 shrink-0 rounded-full" />
                    <div className="flex flex-1 flex-col gap-2">
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                    <Skeleton className="h-6 w-12" />
                  </>
                ) : (
                  <>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-sunken font-display font-semibold">
                      {word[0].toUpperCase()}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="text-small font-medium">{word}</span>
                      <span className="text-caption text-foreground-muted">3일 전에 추가함</span>
                    </div>
                    <Badge>토익</Badge>
                  </>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
