import { Button } from "@/components/ui";
import { ListChecks, Plus } from "lucide-react";

type WordsHeaderProps = {
  total: number;
  /** 필터 적용 중일 때만 넘긴다 */
  matched?: number;
  onCreate: () => void;
  /** 넘기면 "선택" 버튼을 보여준다. 선택할 단어가 없거나 이미 선택 중이면 넘기지 않는다. */
  onEnterSelection?: () => void;
};

export function WordsHeader({
  total,
  matched,
  onCreate,
  onEnterSelection,
}: WordsHeaderProps) {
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

      <div className="flex items-center gap-2">
        {onEnterSelection && (
          <Button variant="secondary" onClick={onEnterSelection}>
            <ListChecks aria-hidden className="size-4" />
            선택
          </Button>
        )}
        <Button onClick={onCreate}>
          <Plus aria-hidden className="size-4" />
          단어 추가
        </Button>
      </div>
    </header>
  );
}
