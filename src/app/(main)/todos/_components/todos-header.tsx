import { Button } from "@/components/ui";
import { Plus } from "lucide-react";

type TodosHeaderProps = {
  total: number;
  completed: number;
  onCreate: () => void;
};

export function TodosHeader({ total, completed, onCreate }: TodosHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-h3 font-semibold md:text-h2">할 일</h1>
        <p className="text-small text-foreground-muted">
          할 일 {total}개 중{" "}
          <span className="font-medium text-foreground">{completed}개</span>{" "}
          완료
        </p>
      </div>

      <Button onClick={onCreate}>
        <Plus aria-hidden className="size-4" />할 일 추가
      </Button>
    </header>
  );
}
