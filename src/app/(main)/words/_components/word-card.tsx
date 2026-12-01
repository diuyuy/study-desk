import { Card, Tag } from "@/components/ui";
import { cn } from "@/lib/cn";
import { Check, ShoppingBasket } from "lucide-react";
import { formatShortDate } from "../_hooks/word-utils";
import type { WordDto } from "@/shared/schemas/words";

const MAX_VISIBLE_TAGS = 3;

export type ToggleSelectOptions = { shiftKey: boolean };

type WordCardProps = {
  word: WordDto;
  selectedTags: string[];
  onOpen: (id: string) => void;
  onToggleTag: (tag: string) => void;
  /** 선택 모드. 켜져 있으면 카드 클릭이 상세 열기 대신 선택 토글이 된다. */
  selectable?: boolean;
  /** 선택 모드에서 이 카드가 선택됐는지 */
  selected?: boolean;
  onToggleSelect?: (id: string, options: ToggleSelectOptions) => void;
};

/**
 * 인덱스 카드 모양의 단어 카드.
 * 머리선(3.5rem) 위에 단어를, 괘선 간격(1.75rem)에 맞춘 행간으로 뜻을 적는다.
 * 카드 전체를 덮는 버튼으로 상세를 열고, 태그는 그 위에 올려 필터로 쓴다.
 * 선택 모드에서는 같은 버튼이 선택 토글이 되고, 태그 필터는 잠시 꺼 둔다
 * (필터가 바뀌면 선택이 비워지므로 실수로 누르지 않게 한다).
 * 바구니에 담긴 단어는 단어 옆에 채워진 바구니 아이콘으로 표시만 한다(토글은 상세·선택 바에서).
 */
export function WordCard({
  word,
  selectedTags,
  onOpen,
  onToggleTag,
  selectable = false,
  selected = false,
  onToggleSelect,
}: WordCardProps) {
  const visibleTags = word.tags.slice(0, MAX_VISIBLE_TAGS);
  const hiddenCount = word.tags.length - visibleTags.length;

  return (
    <Card
      variant="index"
      className={cn(
        "relative min-h-49 transition-[border-color,box-shadow] duration-120 hover:shadow-floating has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus-ring",
        selectable && "select-none",
        selectable && selected
          ? "border-interactive ring-2 ring-interactive-wash hover:border-interactive"
          : "hover:border-border-strong",
      )}
    >
      {selectable && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-4 right-4 flex size-5 items-center justify-center rounded-full border transition-colors duration-120",
            selected
              ? "border-interactive bg-interactive text-surface"
              : "border-border-strong bg-surface",
          )}
        >
          {selected && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      )}

      {/* 발음은 상세에서만 보여주고, 카드에서는 단어만 한 줄로 적는다 */}
      <div
        className={cn(
          "flex h-14 items-end gap-1.5 px-5 pb-2",
          selectable && "pr-12",
        )}
      >
        <h3
          title={word.term}
          className="min-w-0 font-display text-h4 font-semibold"
        >
          <button
            type="button"
            aria-pressed={selectable ? selected : undefined}
            onClick={(event) =>
              selectable
                ? onToggleSelect?.(word.id, { shiftKey: event.shiftKey })
                : onOpen(word.id)
            }
            className="block max-w-full truncate text-left after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none"
          >
            {word.term}
            {word.inBasket && <span className="sr-only">, 바구니에 담김</span>}
          </button>
        </h3>
        {/* 카드 전체 버튼 아래에 깔리는 장식용 표시. 의미는 버튼 안의 sr-only 문구로 전달한다. */}
        {word.inBasket && (
          <ShoppingBasket
            aria-hidden
            className="mb-1.5 size-4 shrink-0 fill-current text-interactive"
          />
        )}
      </div>

      <div className="flex flex-1 flex-col px-5">
        <p className="line-clamp-2 text-body leading-7">{word.meaning}</p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-3 pb-3.5">
          {/* 항상 한 줄: 공간이 모자라면 태그가 말줄임으로 줄어든다 */}
          <ul
            inert={selectable}
            className="flex min-w-0 flex-1 items-center gap-1.5"
          >
            {visibleTags.map((tag) => (
              <li
                key={tag}
                className={cn("flex min-w-0", !selectable && "relative z-10")}
              >
                <Tag
                  size="sm"
                  selected={selectedTags.includes(tag)}
                  onClick={() => onToggleTag(tag)}
                  title={`#${tag}`}
                  aria-label={`#${tag} 태그로 거르기`}
                  className="max-w-full min-w-0"
                >
                  <span className="truncate">#{tag}</span>
                </Tag>
              </li>
            ))}
            {hiddenCount > 0 && (
              <li className="shrink-0 text-caption text-foreground-subtle">
                +{hiddenCount}
              </li>
            )}
          </ul>

          <span className="shrink-0 text-caption text-foreground-subtle">
            {word.lastReviewedAt ? (
              <>{formatShortDate(word.lastReviewedAt)} 복습</>
            ) : (
              <span className="rounded-control bg-mark-wash px-1.5 py-0.5 text-foreground-muted">
                복습 전
              </span>
            )}
          </span>
        </div>
      </div>
    </Card>
  );
}
