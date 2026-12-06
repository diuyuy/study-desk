"use client";

import { useReview } from "@/features/review/review-store";
import type {
  GetReviewListParams,
  GetReviewWordListParams,
} from "../_apis/review.api";
import { getReviewWordStatus, type ReviewWordStatus } from "./review-word-status";
import { useReviewNotesQuery } from "./use-review-notes-query";
import { useReviewWordsQuery } from "./use-review-words-query";

/** 노트·단어 목록을 같은 모양으로 그리기 위한 항목 */
export type ReviewListItem = {
  id: string;
  title: string;
  detail: string;
  lastReviewedAt: string | null;
  /** 단어만 있다. SM-2 상태로 계산한 복습 권장 정도. */
  status?: ReviewWordStatus;
};

/** 현재 탭·조회 조건에 맞는 복습 목록을 조회해 공통 항목 형태로 돌려준다. */
export function useReviewItems() {
  const tab = useReview((state) => state.tab);
  const sources = useReview((state) => state.sources);
  const preset = useReview((state) => state.preset);
  const limits = useReview((state) => state.limits);
  const isWords = tab === "words";

  const noteSource = sources.notes;
  const noteParams: GetReviewListParams =
    noteSource === "oldest"
      ? { source: noteSource, limit: limits.notes }
      : noteSource === "preset"
        ? { source: noteSource, preset }
        : { source: noteSource };

  const wordSource = sources.words;
  const wordParams: GetReviewWordListParams =
    wordSource === "oldest" || wordSource === "recommended"
      ? { source: wordSource, limit: limits.words }
      : wordSource === "preset"
        ? { source: wordSource, preset }
        : { source: wordSource };

  const notesQuery = useReviewNotesQuery(noteParams, { enabled: !isWords });
  const wordsQuery = useReviewWordsQuery(wordParams, { enabled: isWords });
  const query = isWords ? wordsQuery : notesQuery;

  const items: ReviewListItem[] = isWords
    ? (wordsQuery.data?.items.map((word) => ({
        id: word.id,
        title: word.term,
        detail: word.meaning,
        lastReviewedAt: word.lastReviewedAt,
        status: getReviewWordStatus(word),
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
