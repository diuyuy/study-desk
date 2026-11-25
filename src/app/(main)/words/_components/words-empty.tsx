import { Button } from "@/components/ui";
import { BookA, SearchX } from "lucide-react";

type WordsEmptyProps =
  | { kind: "no-words"; onCreate: () => void }
  | { kind: "no-results"; onReset: () => void };

export function WordsEmpty(props: WordsEmptyProps) {
  const noWords = props.kind === "no-words";
  const Icon = noWords ? BookA : SearchX;

  return (
    <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-border-strong px-6 py-16 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-surface-sunken text-foreground-muted">
        <Icon aria-hidden className="size-6" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-display text-h4 font-semibold">
          {noWords ? "아직 단어가 없어요" : "조건에 맞는 단어가 없어요"}
        </p>
        <p className="text-small text-foreground-muted">
          {noWords
            ? "외우고 싶은 단어나 숙어를 하나씩 모아 보세요."
            : "다른 검색어를 써 보거나 태그 선택을 풀어 보세요."}
        </p>
      </div>
      {props.kind === "no-words" ? (
        <Button onClick={props.onCreate}>첫 단어 추가하기</Button>
      ) : (
        <Button variant="secondary" onClick={props.onReset}>
          검색·필터 초기화
        </Button>
      )}
    </div>
  );
}
