import { Button } from "@/components/ui";
import { Plus } from "lucide-react";

type WordsHeaderProps = {
  total: number;
  /** 필터 적용 중일 때만 넘긴다 */
  matched?: number;
  onCreate: () => void;
};

export function WordsHeader({ total, matched, onCreate }: WordsHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-h3 font-semibold md:text-h2">
          단어장
        </h1>
        <p className="text-small text-foreground-muted">
          {matched === undefined ? (
            <>단어 {total}개</>
          ) : (
            <>
              단어 {total}개 중{" "}
              <span className="font-medium text-foreground">{matched}개</span>
            </>
          )}
        </p>
      </div>

      <Button onClick={onCreate}>
        <Plus aria-hidden className="size-4" />
        단어 추가
      </Button>
    </header>
  );
}
