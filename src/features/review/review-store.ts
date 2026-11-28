"use client";

import { create } from "zustand";
import { today, type Source, type Preset } from "./review-data";

type ReviewState = {
  tab: "notes" | "words";
  source: Source;
  preset: Preset;
  limit: number;
  selected: string[];
  history: Record<string, string>;
  markReviewed: (id: string) => void;
};

export const useReview = create<ReviewState>((set) => ({
  tab: "notes",
  source: "oldest",
  preset: "week",
  limit: 5,
  selected: [],
  history: {},
  markReviewed: (id) =>
    set((state) => ({ history: { ...state.history, [id]: today } })),
}));
