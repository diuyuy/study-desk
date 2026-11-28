import {
  entries,
  initialNotes,
  type NoteEntry,
} from "@/app/(main)/notes/mock-notes";
import { MOCK_WORDS } from "@/app/(main)/words/_components/mock-words";

// 기존 목업이 작성된 주를 기준으로 모든 프리셋을 미리 볼 수 있게 한다.
export const today = "2026-11-28";
const weekStart = "2026-11-23";
const monthAgo = "2026-10-28";

export type ReviewItem = {
  id: string;
  title: string;
  detail: string;
  created: string;
  reviewed: string | null;
  basket: boolean;
};

const noteHistory: Record<string, [string, string | null]> = {
  derivative: ["2026-09-10", "2026-10-15"],
  tangent: ["2026-11-24", null],
  "parabola-tangent": ["2026-10-01", "2026-11-15"],
  "chain-rule": ["2026-09-02", "2026-10-02"],
  subjunctive: ["2026-11-23", null],
  "weekly-memo": ["2026-11-22", "2026-11-24"],
};

function noteItems(tree: NoteEntry[], path: string[]): ReviewItem[] {
  return tree.flatMap((entry) => {
    if ("folder" in entry)
      return noteItems(entry.children, [...path, entry.folder]);
    const id = entry.noteId;
    const [created, reviewed] = noteHistory[id];
    return [
      {
        id,
        title: initialNotes[id].title,
        detail: path.join(" / ") || "내 노트",
        created,
        reviewed,
        basket: ["derivative", "subjunctive"].includes(id),
      },
    ];
  });
}

export const notes = noteItems(entries, []);
export const words: ReviewItem[] = MOCK_WORDS.map((word) => ({
  id: word.id,
  title: word.term,
  detail: word.meaning,
  created: word.id === "w-15" ? "2026-09-25" : word.createdAt.slice(0, 10),
  reviewed:
    word.id === "w-15"
      ? "2026-10-12"
      : (word.lastReviewedAt?.slice(0, 10) ?? null),
  basket: ["w-01", "w-05", "w-09"].includes(word.id),
}));

export type Source = "oldest" | "preset" | "basket";
export type Preset = "week" | "never" | "month";

export function getList(
  items: ReviewItem[],
  history: Record<string, string>,
  source: Source,
  preset: Preset,
  limit: number,
) {
  const sorted = items
    .map((item) => ({ ...item, reviewed: history[item.id] ?? item.reviewed }))
    .sort(
      (a, b) =>
        (a.reviewed ?? "").localeCompare(b.reviewed ?? "") ||
        a.created.localeCompare(b.created),
    );
  if (source === "oldest") return sorted.slice(0, limit);
  if (source === "basket") return sorted.filter((item) => item.basket);
  if (preset === "never") return sorted.filter((item) => !item.reviewed);
  if (preset === "month")
    return sorted.filter((item) => item.reviewed && item.reviewed < monthAgo);
  return sorted.filter(
    (item) => item.created >= weekStart && item.created <= today,
  );
}
