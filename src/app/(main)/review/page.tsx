"use client";

import { Button, buttonStyles, Skeleton } from "@/components/ui";
import { useReview, type SelectedWord } from "@/features/review/review-store";
import type { ReviewPresetDto } from "@/shared/schemas/reviews";
import { BookOpen, ChevronRight, Layers2, NotebookPen } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formatDate } from "../words/_hooks/word-utils";
import type { GetReviewListParams } from "./_apis/review.api";
import { useReviewNotesQuery } from "./_hooks/use-review-notes-query";
import { useReviewWordsQuery } from "./_hooks/use-review-words-query";

const modes = {
  oldest: "오래된 순",
  preset: "프리셋",
  basket: "복습 바구니",
} as const;
const inputStyle =
  "rounded-control border border-border-strong bg-surface px-3 py-2 text-small";

type ReviewListItem = {
  id: string;
  title: string;
  detail: string;
  lastReviewedAt: string | null;
};

export default function ReviewPage() {
  const { tab, source, preset, limit, selected } = useReview();
  const [expanded, setExpanded] = useState(false);
  const isWords = tab === "words";
  const noun = isWords ? "단어" : "노트";

  const params: GetReviewListParams =
    source === "oldest"
      ? { source, limit }
      : source === "preset"
        ? { source, preset }
        : { source };

  const notesQuery = useReviewNotesQuery(params, { enabled: !isWords });
  const wordsQuery = useReviewWordsQuery(params, { enabled: isWords });
  const query = isWords ? wordsQuery : notesQuery;

  const items: ReviewListItem[] = isWords
    ? (wordsQuery.data?.items.map((word) => ({
        id: word.id,
        title: word.term,
        detail: word.meaning,
        lastReviewedAt: word.lastReviewedAt,
      })) ?? [])
    : (notesQuery.data?.items.map((note) => ({
        id: note.id,
        title: note.title || "제목 없음",
        detail: note.folderPath.join(" / ") || "내 노트",
        lastReviewedAt: note.lastReviewedAt,
      })) ?? []);

  const selectedIds = selected.map((word) => word.id);
  const allSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(item.id));

  function toggle(words: SelectedWord[], on: boolean) {
    const ids = words.map((word) => word.id);
    useReview.setState((state) => ({
      selected: on
        ? [
            ...state.selected,
            ...words.filter(
              (word) => !state.selected.some((s) => s.id === word.id),
            ),
          ]
        : state.selected.filter((word) => !ids.includes(word.id)),
    }));
  }

  const toSelected = (item: ReviewListItem): SelectedWord => ({
    id: item.id,
    term: item.title,
  });

  return (
    <div className="mx-auto flex min-h-full max-w-4xl flex-col gap-6 px-4 py-6 md:px-10 md:py-10">
      <h1 className="font-display text-h3 font-semibold md:text-h2">복습</h1>
      <div className="flex gap-5 border-b border-border">
        {(["notes", "words"] as const).map((key) => {
          const Icon = key === "notes" ? NotebookPen : Layers2;
          return (
            <button
              key={key}
              aria-pressed={tab === key}
              onClick={() => useReview.setState({ tab: key })}
              className={`flex items-center gap-2 border-b-2 pb-3 font-semibold ${tab === key ? "border-primary text-primary" : "border-transparent text-foreground-muted"}`}
            >
              <Icon size={18} />
              {key === "notes" ? "노트" : "단어"}
            </button>
          );
        })}
      </div>
      <section
        aria-label="조회 조건"
        className="space-y-4 rounded-xl border border-border bg-surface p-4"
      >
        <div className="flex flex-wrap gap-1">
          {(["oldest", "preset", "basket"] as const).map((key) => (
            <Button
              key={key}
              size="sm"
              aria-pressed={source === key}
              variant={source === key ? "primary" : "ghost"}
              onClick={() => useReview.setState({ source: key })}
            >
              {modes[key]}
            </Button>
          ))}
        </div>
        {source === "oldest" && (
          <label className="flex items-center gap-3 text-small">
            조회 개수
            <select
              className={inputStyle}
              value={limit}
              onChange={(e) =>
                useReview.setState({ limit: Number(e.target.value) })
              }
            >
              {[3, 5, 10, 20].map((n) => (
                <option key={n} value={n}>
                  {n}개
                </option>
              ))}
            </select>
          </label>
        )}
        {source === "preset" && (
          <select
            className={inputStyle}
            aria-label="복습 프리셋"
            value={preset}
            onChange={(e) =>
              useReview.setState({ preset: e.target.value as ReviewPresetDto })
            }
          >
            <option value="week">
              이번 주에 {isWords ? "추가한 단어" : "쓴 노트"}
            </option>
            <option value="never">한 번도 복습 안 한 {noun}</option>
            <option value="month">한 달 넘게 복습 안 한 {noun}</option>
          </select>
        )}
      </section>
      <section aria-busy={query.isPending}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lead font-semibold">
            {query.isPending ? (
              <Skeleton className="h-6 w-20" />
            ) : (
              `${noun} ${items.length}개`
            )}
          </h2>
          {isWords && items.length > 0 && (
            <label className="flex items-center gap-2 text-small">
              <input
                type="checkbox"
                checked={allSelected}
                ref={(el) => {
                  if (el)
                    el.indeterminate =
                      !allSelected &&
                      items.some((item) => selectedIds.includes(item.id));
                }}
                onChange={(e) =>
                  toggle(items.map(toSelected), e.target.checked)
                }
              />
              현재 목록 전체 선택
            </label>
          )}
        </div>
        {query.isPending ? (
          <ul className="divide-y divide-border border-y border-border">
            {Array.from({ length: 3 }, (_, i) => (
              <li key={i} className="flex items-center gap-3 px-2 py-4">
                <span className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3.5 w-1/2" />
                </span>
                <Skeleton className="h-3 w-20" />
              </li>
            ))}
          </ul>
        ) : query.isError ? (
          <div className="flex flex-col items-center gap-3 py-8 text-small text-foreground-muted">
            <p>{noun} 목록을 불러오지 못했어요.</p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => query.refetch()}
            >
              다시 시도
            </Button>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border border-y border-border">
              {items.map((item) => {
                const body = (
                  <>
                    <span className="min-w-0 flex-1">
                      <strong className="block wrap-break-word">
                        {item.title}
                      </strong>
                      <span className="block text-small text-foreground-muted">
                        {item.detail}
                      </span>
                    </span>
                    <span className="max-w-24 text-right text-xs text-foreground-muted sm:max-w-none">
                      {item.lastReviewedAt
                        ? `마지막 복습 ${formatDate(item.lastReviewedAt)}`
                        : "복습한 적 없음"}
                    </span>
                  </>
                );
                const row =
                  "flex cursor-pointer items-center gap-3 px-2 py-4 hover:bg-surface-sunken";
                return (
                  <li key={item.id}>
                    {isWords ? (
                      <label className={row}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(item.id)}
                          onChange={(e) =>
                            toggle([toSelected(item)], e.target.checked)
                          }
                        />
                        {body}
                      </label>
                    ) : (
                      <Link className={row} href={`/review/notes/${item.id}`}>
                        <BookOpen
                          className="shrink-0 text-foreground-muted"
                          size={18}
                        />
                        {body}
                        <ChevronRight size={16} />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
            {!items.length && (
              <p className="py-8 text-center text-small text-foreground-muted">
                조건에 맞는 {noun}가 없어요. 다른 조건을 선택해 보세요.
              </p>
            )}
          </>
        )}
      </section>
      {isWords && (
        <aside className="sticky bottom-0 mt-auto rounded-xl border border-border bg-surface p-3 shadow-sm">
          {expanded && selected.length > 0 && (
            <div className="mb-3 flex max-h-32 flex-wrap gap-2 overflow-auto">
              {selected.map((word) => (
                <Button
                  variant="secondary"
                  size="sm"
                  key={word.id}
                  aria-label={`${word.term} 선택 해제`}
                  onClick={() => toggle([word], false)}
                >
                  {word.term} ×
                </Button>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <Button
              size="sm"
              variant="ghost"
              aria-expanded={expanded}
              disabled={!selected.length}
              onClick={() => setExpanded(!expanded)}
            >
              선택 {selected.length}개 {expanded ? "접기" : "보기"}
            </Button>
            {selected.length ? (
              <Link
                className={buttonStyles()}
                href={`/review/words?ids=${selectedIds.join(",")}`}
              >
                {selected.length}개 복습하기
              </Link>
            ) : (
              <Button disabled>복습하기</Button>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
