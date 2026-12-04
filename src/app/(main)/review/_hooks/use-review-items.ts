"use client";

import { useReview } from "@/features/review/review-store";
import type { GetReviewListParams } from "../_apis/review.api";
import { useReviewNotesQuery } from "./use-review-notes-query";
import { useReviewWordsQuery } from "./use-review-words-query";

/** 노트·단어 목록을 같은 모양으로 그리기 위한 항목 */
export type ReviewListItem = {
  id: string;
  title: string;
  detail: string;
  lastReviewedAt: string | null;
};

/** 현재 탭·조회 조건에 맞는 복습 목록을 조회해 공통 항목 형태로 돌려준다. */
export function useReviewItems() {
  const tab = useReview((state) => state.tab);
  const source = useReview((state) => state.source);
  const preset = useReview((state) => state.preset);
  const limit = useReview((state) => state.limits[state.tab]);
  const isWords = tab === "words";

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

  return {
    items,
    isPending: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}
