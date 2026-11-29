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
import { useContextMenu } from "../../_hooks/use-context-menu";
import { COLUMN_META, TODO_DRAG_TYPE } from "../_lib/todo-utils";
import { TODO_STATES, type Todo, type TodoState } from "../_lib/todo-types";

/** 이 속성이 붙은 요소(⋯ 메뉴) 안에서 누르면 드래그를 시작하지 않는다. */
const NO_DRAG_SELECTOR = "[data-no-drag]";

/**
 * 기본 PointerSensor 는 카드 안의 <button> 을 누르면 드래그를 막는다.
 * 카드 전체가 수정 버튼이므로 메뉴 영역만 제외하고 드래그를 허용한다.
 * 클릭과 드래그는 기본 활성 조건(5px 이동 또는 200ms 누름)으로 구분된다.
 * 기본 KeyboardSensor 는 Enter/Space 로 드래그를 시작해 버튼 클릭을 가로채므로 쓰지 않는다.
 */
const CARD_SENSORS = [
  PointerSensor.configure({
    preventActivation: (event) =>
      event.target instanceof Element &&
      event.target.closest(NO_DRAG_SELECTOR) !== null,
  }),
];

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
    sensors: CARD_SENSORS,
  });

  const { buttonRef, menuAt, openMenu, handleOpenChange } = useContextMenu();

  const isComplete = todo.state === "COMPLETE";
  const menuProps = { todo, onEdit, onDelete, onSendTo };

  return (
    <li ref={ref} className="list-none">
      <Card
        className={cn(
          "relative gap-1 px-4 py-3 transition-[border-color,box-shadow,opacity] duration-120 hover:border-border-strong hover:shadow-lifted has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus-ring",
          isDragging && "shadow-floating",
          menuAt && "border-border-strong shadow-lifted",
        )}
      >
        <div className="flex items-start gap-2">
          <h3
            className={cn(
              "min-w-0 flex-1 text-body font-medium wrap-break-word",
              isComplete && "text-foreground-muted line-through",
            )}
          >
            {/* 카드 전체를 덮는 버튼이라 카드 어디를 우클릭해도 메뉴가 열린다 */}
            <button
              ref={buttonRef}
              type="button"
              onClick={() => onEdit(todo)}
              onContextMenu={openMenu}
              className="text-left after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none"
            >
              {todo.title}
            </button>
          </h3>

          <DropdownMenu>
            <DropdownMenuTrigger
              data-no-drag=""
              aria-label={`'${todo.title}' 메뉴`}
              className="relative z-10 -mt-1 -mr-2 grid size-8 shrink-0 place-items-center rounded-control text-foreground-muted transition-colors hover:bg-surface-sunken hover:text-foreground"
            >
              <Ellipsis aria-hidden className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" data-no-drag="">
              <TodoMenuItems {...menuProps} />
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {todo.description && (
          <p className="line-clamp-2 text-small wrap-break-word text-foreground-muted">
            {todo.description}
          </p>
        )}
      </Card>

      {/* 우클릭 메뉴: 우클릭한 위치에 보이지 않는 기준점을 두고 띄운다 */}
      <DropdownMenu open={menuAt !== null} onOpenChange={handleOpenChange}>
        <DropdownMenuTrigger asChild>
          <span
            aria-hidden
            className="pointer-events-none fixed size-0"
            style={menuAt ? { left: menuAt.x, top: menuAt.y } : undefined}
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          sideOffset={0}
          data-no-drag=""
          aria-labelledby={undefined}
          aria-label={`'${todo.title}' 메뉴`}
        >
          <TodoMenuItems {...menuProps} />
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

/** ⋯ 메뉴와 우클릭 메뉴가 함께 쓰는 항목 */
function TodoMenuItems({
  todo,
  onEdit,
  onDelete,
  onSendTo,
}: Omit<TodoCardProps, "index">) {
  return (
    <>
      <DropdownMenuItem onSelect={() => onEdit(todo)}>
        <PencilLine aria-hidden />
        수정
      </DropdownMenuItem>
      {TODO_STATES.filter((state) => state !== todo.state).map((state) => (
        <DropdownMenuItem key={state} onSelect={() => onSendTo(todo, state)}>
          <ArrowRight aria-hidden />
          {COLUMN_META[state].label}로 이동
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="danger" onSelect={() => onDelete(todo)}>
        <Trash2 aria-hidden />
        삭제
      </DropdownMenuItem>
    </>
  );
}
