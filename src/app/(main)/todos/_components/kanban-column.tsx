"use client";

import { Badge, Button, Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useDroppable } from "@dnd-kit/react";
import { BrushCleaning, Plus } from "lucide-react";
import {
  COLUMN_DROP_TYPE,
  COLUMN_META,
  type ColumnDropData,
  TODO_DRAG_TYPE,
} from "../_lib/todo-utils";
import { columnPanelId } from "./kanban-tabs";
import type { Todo, TodoState } from "../_lib/todo-types";
import { TodoCard } from "./todo-card";

/** 카드(Normal)보다 낮춰서, 카드 위에서는 카드가 대상이 되고 빈 공간에서만 컬럼이 대상이 된다. */
const COLUMN_COLLISION_PRIORITY = 1;

type KanbanColumnProps = {
  state: TodoState;
  todos: Todo[];
  /** 모바일 탭 뷰에서 선택된 컬럼인지. md 이상에서는 항상 보인다. */
  active: boolean;
  onAdd: (state: TodoState) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
  onSendTo: (todo: Todo, state: TodoState) => void;
  /** Complete 컬럼에만 넘긴다 */
  onClear?: () => void;
};

export function KanbanColumn({
  state,
  todos,
  active,
  onAdd,
  onEdit,
  onDelete,
  onSendTo,
  onClear,
}: KanbanColumnProps) {
  const { label, tone } = COLUMN_META[state];
  const headingId = `kanban-column-${state}`;

  const { ref, isDropTarget } = useDroppable<ColumnDropData>({
    id: state,
    type: COLUMN_DROP_TYPE,
    accept: TODO_DRAG_TYPE,
    collisionPriority: COLUMN_COLLISION_PRIORITY,
    data: { state },
  });

  return (
    <Card
      variant="sunken"
      id={columnPanelId(state)}
      role="region"
      aria-labelledby={headingId}
      className={cn(
        "min-h-0 max-md:flex-1 md:max-h-full",
        !active && "max-md:hidden",
      )}
    >
      <header className="flex items-center gap-2 px-3 pt-3 pb-2">
        <Badge tone={tone}>
          <span aria-hidden className="size-1.5 rounded-full bg-current" />
          <h2 id={headingId}>{label}</h2>
        </Badge>
        <span className="text-caption text-foreground-subtle">
          {todos.length}
          <span className="sr-only">개</span>
        </span>

        <div className="ml-auto flex items-center">
          {onClear && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClear}
              disabled={todos.length === 0}
              className="px-2"
            >
              <BrushCleaning aria-hidden className="size-4" />
              비우기
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onAdd(state)}
            aria-label={`${label}에 할 일 추가`}
            className="size-8 px-0"
          >
            <Plus aria-hidden className="size-4" />
          </Button>
        </div>
      </header>

      <ul
        ref={ref}
        className={cn(
          "flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto rounded-b-card px-3 pt-1 pb-3 transition-colors duration-120",
          isDropTarget && "bg-interactive-wash",
        )}
      >
        {todos.map((todo, index) => (
          <TodoCard
            key={todo.id}
            todo={todo}
            index={index}
            onEdit={onEdit}
            onDelete={onDelete}
            onSendTo={onSendTo}
          />
        ))}

        {todos.length === 0 && (
          <li className="grid flex-1 place-items-center rounded-card border border-dashed border-border-strong px-4 py-6 text-center text-small text-foreground-subtle">
            {state === "COMPLETE"
              ? "완료한 할 일이 여기에 모여요"
              : "카드를 끌어다 놓거나 + 로 추가해요"}
          </li>
        )}
      </ul>
    </Card>
  );
}
