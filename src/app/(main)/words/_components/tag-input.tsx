"use client";

import {
  Combobox,
  ComboboxAnchor,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { X } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

type TagInputProps = {
  id: string;
  value: string[];
  onChange: (tags: string[]) => void;
  /** 자동완성 후보 (기존 태그) */
  suggestions?: string[];
  placeholder?: string;
  "aria-describedby"?: string;
};

const normalize = (raw: string) => raw.trim().replace(/^#/, "");

/**
 * Enter 나 쉼표로 태그를 추가하고, 빈 입력에서 Backspace 로 마지막 태그를 지운다.
 * 방향키로 기존 태그 후보를 골라 Enter 로 추가할 수도 있다.
 */
export function TagInput({
  id,
  value,
  onChange,
  suggestions = [],
  placeholder,
  "aria-describedby": describedBy,
}: TagInputProps) {
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);

  const query = normalize(draft).toLowerCase();
  const filtered = suggestions.filter(
    (s) => !value.includes(s) && s.toLowerCase().includes(query),
  );

  const add = (raw: string) => {
    const tag = normalize(raw);
    if (tag && !value.includes(tag)) onChange([...value, tag]);
    setDraft("");
  };

  const commit = () => {
    add(draft);
    setOpen(false);
  };

  // Combobox 가 처리하지 않은 키만 넘어온다 (후보가 활성화된 Enter 는 onSelect 로 감)
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // 한글 조합 중 Enter 는 조합 확정용이므로 무시
    if (e.nativeEvent.isComposing) return;

    if (e.key === "Enter" || e.key === ",") {
      // 폼 제출을 막는다
      e.preventDefault();
      commit();
    } else if (e.key === "Backspace" && draft === "" && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <Combobox open={open} onOpenChange={setOpen} onSelect={add}>
      <ComboboxAnchor
        className={cn(
          "flex min-h-10 w-full flex-wrap items-center gap-1.5 rounded-control border border-border-strong bg-surface px-2 py-1.5",
          "transition-[border-color,box-shadow] duration-120 hover:border-foreground-subtle",
          "has-[input:focus-visible]:border-interactive has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-interactive-wash",
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex h-6 items-center gap-1 rounded-control bg-surface-sunken pr-1 pl-2 text-caption font-medium text-foreground-muted"
          >
            #{tag}
            <button
              type="button"
              onClick={() => onChange(value.filter((t) => t !== tag))}
              aria-label={`${tag} 태그 지우기`}
              className="grid size-4 place-items-center rounded-control hover:bg-border hover:text-foreground"
            >
              <X aria-hidden className="size-3" />
            </button>
          </span>
        ))}
        <ComboboxInput
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commit}
          placeholder={value.length === 0 ? placeholder : undefined}
          aria-describedby={describedBy}
          className="h-7 min-w-24 flex-1 bg-transparent px-1 text-body text-foreground placeholder:text-foreground-subtle focus-visible:outline-none"
        />
      </ComboboxAnchor>
      <ComboboxContent>
        {filtered.map((s) => (
          <ComboboxItem key={s} value={s}>
            #{s}
          </ComboboxItem>
        ))}
      </ComboboxContent>
    </Combobox>
  );
}
