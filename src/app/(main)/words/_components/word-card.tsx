import { Card, Tag } from "@/components/ui";
import { formatShortDate } from "../_hooks/word-utils";
import type { Word } from "./mock-words";

const MAX_VISIBLE_TAGS = 3;

type WordCardProps = {
  word: Word;
  selectedTags: string[];
  onOpen: (id: string) => void;
  onToggleTag: (tag: string) => void;
};

/**
 * 인덱스 카드 모양의 단어 카드.
 * 머리선(3.5rem) 위에 단어를, 괘선 간격(1.75rem)에 맞춘 행간으로 뜻을 적는다.
 * 카드 전체를 덮는 버튼으로 상세를 열고, 태그는 그 위에 올려 필터로 쓴다.
 */
export function WordCard({
  word,
  selectedTags,
  onOpen,
  onToggleTag,
}: WordCardProps) {
  const visibleTags = word.tags.slice(0, MAX_VISIBLE_TAGS);
  const hiddenCount = word.tags.length - visibleTags.length;

  return (
    <Card
      variant="index"
      className="relative min-h-49 transition-[border-color,box-shadow] duration-120 hover:border-border-strong hover:shadow-floating has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus-ring"
    >
      <div className="flex h-14 items-end gap-2 px-5 pb-2">
        <h3 className="min-w-0 truncate font-display text-h4 font-semibold">
          <button
            type="button"
            onClick={() => onOpen(word.id)}
            className="text-left after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none"
          >
            {word.term}
          </button>
        </h3>
        {word.pronunciation && (
          <span className="mb-0.5 shrink-0 truncate text-small text-foreground-subtle">
            {word.pronunciation}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-5">
        <p className="line-clamp-2 text-body leading-7">{word.meaning}</p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-3 pb-3.5">
          {/* 항상 한 줄: 공간이 모자라면 태그가 말줄임으로 줄어든다 */}
          <ul className="flex min-w-0 flex-1 items-center gap-1.5">
            {visibleTags.map((tag) => (
              <li key={tag} className="relative z-10 flex min-w-0">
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
