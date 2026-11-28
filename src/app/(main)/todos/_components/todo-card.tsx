"use client";

import {
  Card,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { PointerSensor } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";
import { ArrowRight, Ellipsis, PencilLine, Trash2 } from "lucide-react";
import { COLUMN_META, TODO_DRAG_TYPE } from "../_lib/todo-utils";
import { TODO_STATES, type Todo, type TodoState } from "./mock-todos";

type TodoCardProps = {
  todo: Todo;
  index: number;
  onEdit: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
  onSendTo: (todo: Todo, state: TodoState) => void;
};

/**
 * 칸반 카드. 카드 전체를 덮는 버튼으로 수정 모달을 열고, 포인터로 끌어서 옮긴다.
 * 키보드 사용자는 메뉴의 "~로 이동" 으로 컬럼을 바꿀 수 있다.
 */
export function TodoCard({
  todo,
  index,
  onEdit,
  onDelete,
  onSendTo,
}: TodoCardProps) {
  const { ref, isDragging } = useSortable({
    id: todo.id,
    index,
    group: todo.state,
    type: TODO_DRAG_TYPE,
    accept: TODO_DRAG_TYPE,
    // 기본 KeyboardSensor 는 Enter/Space 로 드래그를 시작해 버튼 클릭을 가로채므로 포인터로만 드래그한다.
    sensors: [PointerSensor],
  });

  const isComplete = todo.state === "COMPLETE";

  return (
    <li ref={ref} className="list-none">
      <Card
        className={cn(
          "relative gap-1 px-4 py-3 transition-[border-color,box-shadow,opacity] duration-120 hover:border-border-strong hover:shadow-lifted has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus-ring",
          isDragging && "shadow-floating",
        )}
      >
        <div className="flex items-start gap-2">
          <h3
            className={cn(
              "min-w-0 flex-1 text-body font-medium break-words",
              isComplete && "text-foreground-muted line-through",
            )}
          >
            <button
              type="button"
              onClick={() => onEdit(todo)}
              className="text-left after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none"
            >
              {todo.title}
            </button>
          </h3>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={`'${todo.title}' 메뉴`}
              className="relative z-10 -mt-1 -mr-2 grid size-8 shrink-0 place-items-center rounded-control text-foreground-muted transition-colors hover:bg-surface-sunken hover:text-foreground"
            >
              <Ellipsis aria-hidden className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onEdit(todo)}>
                <PencilLine aria-hidden />
                수정
              </DropdownMenuItem>
              {TODO_STATES.filter((state) => state !== todo.state).map(
                (state) => (
                  <DropdownMenuItem
                    key={state}
                    onSelect={() => onSendTo(todo, state)}
                  >
                    <ArrowRight aria-hidden />
                    {COLUMN_META[state].label}로 이동
                  </DropdownMenuItem>
                ),
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="danger"
                onSelect={() => onDelete(todo)}
              >
                <Trash2 aria-hidden />
                삭제
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {todo.description && (
          <p className="line-clamp-2 text-small break-words text-foreground-muted">
            {todo.description}
          </p>
        )}
      </Card>
    </li>
  );
}
