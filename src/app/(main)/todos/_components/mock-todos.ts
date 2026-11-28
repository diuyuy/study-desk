import { generateNKeysBetween } from "fractional-indexing";

/** DB 의 todo_state enum 과 같은 값. 클라이언트 번들에 drizzle 을 끌어오지 않도록 따로 둔다. */
export const TODO_STATES = ["TODO", "PROGRESS", "COMPLETE"] as const;
export type TodoState = (typeof TODO_STATES)[number];

export type Todo = {
  id: string;
  title: string;
  description: string | null;
  state: TodoState;
  /** fractional-indexing 정렬 키. 같은 state 안에서 오름차순으로 정렬한다. */
  position: string;
  createdAt: string;
  updatedAt: string;
};

export type TodoInput = Pick<Todo, "title" | "description">;

const SEED: Record<TodoState, TodoInput[]> = {
  TODO: [
    {
      title: "토익 RC Part 5 문제 30개 풀기",
      description: "틀린 문제는 단어장에 추가하기",
    },
    { title: "운영체제 3장 정리", description: "프로세스 vs 스레드 비교 표" },
    { title: "알고리즘 스터디 발표 준비", description: null },
  ],
  PROGRESS: [
    {
      title: "네트워크 강의 5강 듣기",
      description: "TCP 3-way handshake 부분 다시 보기",
    },
    { title: "영단어 50개 복습", description: null },
  ],
  COMPLETE: [
    { title: "자료구조 과제 제출", description: "힙 정렬 구현" },
    { title: "노트 폴더 정리", description: null },
  ],
};

function buildMockTodos(): Todo[] {
  const now = new Date().toISOString();
  return TODO_STATES.flatMap((state) => {
    const items = SEED[state];
    const keys = generateNKeysBetween(null, null, items.length);
    return items.map((item, i) => ({
      ...item,
      id: `${state.toLowerCase()}-${i + 1}`,
      state,
      position: keys[i],
      createdAt: now,
      updatedAt: now,
    }));
  });
}

export const MOCK_TODOS: Todo[] = buildMockTodos();
