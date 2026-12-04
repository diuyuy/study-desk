"use client";

import { useReview } from "@/features/review/review-store";
import { Layers2, NotebookPen } from "lucide-react";

const tabs = [
  { key: "notes", label: "노트", Icon: NotebookPen },
  { key: "words", label: "단어", Icon: Layers2 },
] as const;

export function ReviewTabs() {
  const tab = useReview((state) => state.tab);

  return (
    <div className="flex gap-5 border-b border-border">
      {tabs.map(({ key, label, Icon }) => (
        <button
          key={key}
          aria-pressed={tab === key}
          onClick={() => useReview.setState({ tab: key })}
          className={`flex items-center gap-2 border-b-2 pb-3 font-semibold ${tab === key ? "border-primary text-primary" : "border-transparent text-foreground-muted"}`}
        >
          <Icon size={18} />
          {label}
        </button>
      ))}
    </div>
  );
}
