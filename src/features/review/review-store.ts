"use client";

import type {
  ReviewPresetDto,
  ReviewSourceDto,
  ReviewWordSourceDto,
} from "@/shared/schemas/reviews";
import { create } from "zustand";

/** 선택한 단어. 현재 목록에 없는 단어도 선택 칩에 표시할 수 있도록 단어명을 함께 저장한다. */
export type SelectedWord = { id: string; term: string };

export type ReviewTab = "notes" | "words";

/** 탭별 조회 방식. "추천"은 SM-2 상태가 있는 단어 탭에서만 쓸 수 있다. */
export type ReviewSources = {
  notes: ReviewSourceDto;
  words: ReviewWordSourceDto;
};

/** 탭별로 "오래된 순"·"추천" 조회 시 고를 수 있는 개수. 기본값은 store 초기값(limits)을 따른다. */
export const REVIEW_LIMIT_OPTIONS: Record<ReviewTab, number[]> = {
  notes: [3, 5, 10, 20],
  words: [15, 20, 30, 40],
};

type ReviewState = {
  tab: ReviewTab;
  /** 조회 방식. 탭마다 따로 기억한다. */
  sources: ReviewSources;
  preset: ReviewPresetDto;
  /** "오래된 순"·"추천" 조회 개수. 탭마다 따로 기억한다. */
  limits: Record<ReviewTab, number>;
  selected: SelectedWord[];
};

export const useReview = create<ReviewState>(() => ({
  tab: "notes",
  sources: { notes: "oldest", words: "recommended" },
  preset: "week",
  limits: { notes: 5, words: 20 },
  selected: [],
}));

/** 선택 목록을 비운다. store 는 클라이언트 내비게이션 동안 유지되므로 복습을 마치면 직접 초기화해야 한다. */
export function clearSelectedWords() {
  useReview.setState({ selected: [] });
}

/** 단어들을 선택 목록에 추가(on)하거나 제거한다. 이미 선택된 단어는 중복으로 담지 않는다. */
export function toggleSelectedWords(words: SelectedWord[], on: boolean) {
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
