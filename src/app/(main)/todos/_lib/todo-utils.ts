import type { BadgeTone } from "@/components/ui";
import type { DragOverEvent } from "@dnd-kit/react";
import { generateKeyBetween } from "fractional-indexing";
import {
  TODO_STATES,
  type Todo,
  type TodoState,
} from "../_components/mock-todos";

/** state 별로 position 오름차순 정렬된 목록 */
export type TodoColumns = Record<TodoState, Todo[]>;

export const TODO_DRAG_TYPE = "todo";
/** 컬럼 빈 공간, 모바일 탭처럼 "이 컬럼 맨 끝으로" 를 뜻하는 드롭 대상 */
export const COLUMN_DROP_TYPE = "column";

export type ColumnDropData = { state: TodoState };

type DropTarget = NonNullable<DragOverEvent["operation"]["target"]>;

/** 컬럼(또는 탭) 드롭 대상이면 그 state 를, 카드면 null 을 돌려준다. */
export function columnStateOf(target: DropTarget): TodoState | null {
  if (target.type !== COLUMN_DROP_TYPE) return null;
  const state = (target.data as Partial<ColumnDropData> | undefined)?.state;
  return isTodoState(state) ? state : null;
}

/** 모바일 탭 드롭 대상 id. 컬럼 드롭 대상(id = state)과 겹치지 않게 접두사를 붙인다. */
export const tabDropId = (state: TodoState) => `tab:${state}`;

export const COLUMN_META: Record<
  TodoState,
  { label: string; tone: BadgeTone }
> = {
  TODO: { label: "Todo", tone: "todo" },
  PROGRESS: { label: "In Progress", tone: "progress" },
  COMPLETE: { label: "Complete", tone: "done" },
};

export function isTodoState(value: unknown): value is TodoState {
  return TODO_STATES.includes(value as TodoState);
}

const byPosition = (a: Todo, b: Todo) =>
  a.position < b.position ? -1 : a.position > b.position ? 1 : 0;

export function groupTodos(todos: Todo[]): TodoColumns {
  const columns: TodoColumns = { TODO: [], PROGRESS: [], COMPLETE: [] };
  for (const todo of todos) columns[todo.state].push(todo);
  for (const state of TODO_STATES) columns[state].sort(byPosition);
  return columns;
}

type Location = { state: TodoState; index: number };

export function findTodo(
  columns: TodoColumns,
  id: string | number,
): Location | null {
  for (const state of TODO_STATES) {
    const index = columns[state].findIndex((todo) => todo.id === id);
    if (index !== -1) return { state, index };
  }
  return null;
}

/** from 위치의 카드를 빼서 toState 의 toIndex 에 끼운다. (같은 컬럼이면 arrayMove 와 같다) */
function relocate(
  columns: TodoColumns,
  from: Location,
  toState: TodoState,
  toIndex: number,
): TodoColumns {
  const todo = columns[from.state][from.index];
  const source = columns[from.state].toSpliced(from.index, 1);
  const target = from.state === toState ? source : columns[toState];
  return {
    ...columns,
    [from.state]: source,
    [toState]: target.toSpliced(toIndex, 0, { ...todo, state: toState }),
  };
}

/**
 * 드래그 중(dragover) 카드 위치를 옮긴다. position 은 아직 바꾸지 않는다.
 * - 카드 위: 같은 컬럼이면 그 자리로, 다른 컬럼이면 포인터가 카드 중앙보다 아래일 때 뒤에 끼운다.
 * - 컬럼 빈 공간·모바일 탭 위: 다른 컬럼이면 맨 끝에 붙인다. (빈 컬럼으로 옮길 때 필요)
 */
export function moveTodo(
  columns: TodoColumns,
  operation: DragOverEvent["operation"],
): TodoColumns {
  const { source, target } = operation;
  if (!source || !target || source.id === target.id) return columns;

  const from = findTodo(columns, source.id);
  if (!from) return columns;

  const columnState = columnStateOf(target);
  if (columnState) {
    if (columnState === from.state) return columns;
    return relocate(columns, from, columnState, columns[columnState].length);
  }

  const to = findTodo(columns, target.id);
  if (!to) return columns;
  if (to.state === from.state) {
    return to.index === from.index
      ? columns
      : relocate(columns, from, to.state, to.index);
  }

  const pointerY =
    operation.shape?.current.center.y ?? operation.position.current.y;
  const isBelow = !!target.shape && pointerY > target.shape.center.y;
  return relocate(columns, from, to.state, to.index + (isBelow ? 1 : 0));
}

/** 지금 놓인 자리의 앞뒤 카드 사이로 position 을 새로 매긴다. */
function reposition(columns: TodoColumns, at: Location): TodoColumns {
  const list = columns[at.state];
  const prev = list[at.index - 1]?.position ?? null;
  const next = list[at.index + 1]?.position ?? null;
  const updated: Todo = {
    ...list[at.index],
    position: generateKeyBetween(prev, next),
    updatedAt: new Date().toISOString(),
  };
  return { ...columns, [at.state]: list.with(at.index, updated) };
}

/**
 * 드롭(dragend) 시 확정. 드래그 전과 자리가 같으면 그대로 둔다.
 * API 연동 시 바뀐 카드 하나의 { state, position } 만 PATCH 하면 된다.
 */
export function commitMove(
  columns: TodoColumns,
  before: TodoColumns,
  id: string | number,
): { columns: TodoColumns; moved: Todo | null } {
  const now = findTodo(columns, id);
  const prev = findTodo(before, id);
  if (!now || !prev) return { columns, moved: null };
  if (now.state === prev.state && now.index === prev.index) {
    return { columns, moved: null };
  }
  const next = reposition(columns, now);
  return { columns: next, moved: next[now.state][now.index] };
}

/** 메뉴로 다른 컬럼으로 보낼 때: 대상 컬럼 맨 끝에 붙인다. */
export function sendTodoTo(
  columns: TodoColumns,
  id: string,
  state: TodoState,
): TodoColumns {
  const from = findTodo(columns, id);
  if (!from || from.state === state) return columns;
  const moved = relocate(columns, from, state, columns[state].length);
  return reposition(moved, { state, index: moved[state].length - 1 });
}

/** 컬럼 맨 끝에 올 position */
export function lastPosition(list: Todo[]): string {
  return generateKeyBetween(list.at(-1)?.position ?? null, null);
}
