import { Button, buttonStyles } from "@/components/ui";
import { Play, Plus } from "lucide-react";
import Link from "next/link";

type WordsHeaderProps = {
  total: number;
  /** 필터 적용 중일 때만 넘긴다 */
  matched?: number;
  /** 선택된 태그가 있으면 해당 태그 단어만 복습한다 */
  reviewTags: string[];
  onCreate: () => void;
};

export function WordsHeader({ total, matched, reviewTags, onCreate }: WordsHeaderProps) {
  const reviewQuery = new URLSearchParams(reviewTags.map((t) => ["tag", t])).toString();
  const reviewHref = reviewQuery ? `/words/review?${reviewQuery}` : "/words/review";

  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-h3 font-semibold md:text-h2">단어장</h1>
        <p className="text-small text-foreground-muted">
          {matched === undefined ? (
            <>단어 {total}개</>
          ) : (
            <>
              단어 {total}개 중 <span className="font-medium text-foreground">{matched}개</span>
            </>
          )}
        </p>
      </div>

      <div className="flex gap-2">
        <Link
          href={reviewHref}
          aria-disabled={total === 0}
          className={buttonStyles({
            variant: "secondary",
            className: total === 0 ? "pointer-events-none opacity-45" : undefined,
          })}
        >
          <Play aria-hidden className="size-4" />
          {reviewTags.length > 0 ? "선택한 태그 복습" : "복습 시작"}
        </Link>
        <Button onClick={onCreate}>
          <Plus aria-hidden className="size-4" />
          단어 추가
        </Button>
      </div>
    </header>
  );
}
