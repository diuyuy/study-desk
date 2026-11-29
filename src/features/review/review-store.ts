"use client";

import type {
  ReviewPresetDto,
  ReviewSourceDto,
} from "@/shared/schemas/reviews";
import { create } from "zustand";

/** 선택한 단어. 현재 목록에 없는 단어도 선택 칩에 표시할 수 있도록 단어명을 함께 저장한다. */
export type SelectedWord = { id: string; term: string };

type ReviewState = {
  tab: "notes" | "words";
  source: ReviewSourceDto;
  preset: ReviewPresetDto;
  limit: number;
  selected: SelectedWord[];
};

export const useReview = create<ReviewState>(() => ({
  tab: "notes",
  source: "oldest",
  preset: "week",
  limit: 5,
  selected: [],
}));
