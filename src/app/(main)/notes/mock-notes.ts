import type { JSONContent } from "@tiptap/react";

export type StudyNote = {
  id: string;
  title: string;
  /** Tiptap 문서 JSON. DB의 notes.content(jsonb)에 그대로 저장한다. */
  content: JSONContent;
  /** ISO 8601 */
  updatedAt: string;
  /** 복습 바구니에 담겼는지. DB의 notes.in_basket 에 대응한다. */
  inBasket: boolean;
};

export type NoteEntry =
  | { noteId: string }
  | { folder: string; children: NoteEntry[]; expanded?: boolean };

// ---- 목업 문서를 짧게 쓰기 위한 헬퍼 ---------------------------------------
const text = (value: string): JSONContent => ({ type: "text", text: value });
const heading = (level: 2 | 3, value: string): JSONContent => ({
  type: "heading",
  attrs: { level },
  content: [text(value)],
});
const paragraph = (...content: JSONContent[]): JSONContent => ({
  type: "paragraph",
  content,
});
const inlineMath = (latex: string): JSONContent => ({
  type: "inlineMath",
  attrs: { latex },
});
const blockMath = (latex: string): JSONContent => ({
  type: "blockMath",
  attrs: { latex },
});
const orderedList = (...items: JSONContent[][]): JSONContent => ({
  type: "orderedList",
  content: items.map((content) => ({
    type: "listItem",
    content: [paragraph(...content)],
  })),
});
const doc = (...content: JSONContent[]): JSONContent => ({
  type: "doc",
  content,
});

export const initialNotes: Record<string, StudyNote> = {
  derivative: {
    id: "derivative",
    title: "미분계수의 정의",
    updatedAt: "2026-11-25T14:10:00+09:00",
    inBasket: true,
    content: doc(
      heading(2, "평균변화율에서 미분계수로"),
      paragraph(
        text(
          "곡선 위의 두 점을 잇는 직선의 기울기는 그 구간의 평균변화율이다. 두 점 사이의 가로 거리 ",
        ),
        inlineMath("h"),
        text(
          "를 0에 가깝게 줄여 보자. 기울기가 하나의 값에 가까워지면 그 값이 바로 ",
        ),
        inlineMath("x = a"),
        text("에서의 미분계수다."),
      ),
      blockMath("f'(a) = \\lim_{h \\to 0} \\frac{f(a + h) - f(a)}{h}"),
      heading(3, "예제: f(x) = x²일 때, x = 3에서의 기울기"),
      orderedList(
        [
          text("정의에 대입하면 평균변화율은 "),
          inlineMath("\\frac{(3 + h)^2 - 9}{h}"),
          text(" 이다."),
        ],
        [
          text("분자를 전개하고 "),
          inlineMath("h"),
          text("로 나누면 "),
          inlineMath("6 + h"),
          text("가 남는다."),
        ],
        [inlineMath("h"), text("가 0에 가까워질 때 기울기는 6에 가까워진다.")],
      ),
    ),
  },
  tangent: {
    id: "tangent",
    title: "접선의 방정식",
    updatedAt: "2026-11-25T15:00:00+09:00",
    inBasket: false,
    content: doc(
      heading(2, "한 점과 기울기로 직선 구하기"),
      paragraph(
        text(
          "접점의 좌표와 그 점에서의 미분계수를 알면 접선의 방정식을 구할 수 있다.",
        ),
      ),
      heading(3, "접점이 (1, 1)이고 기울기가 2인 경우"),
      orderedList(
        [
          text("점과 기울기를 대입하면 "),
          inlineMath("y - 1 = 2(x - 1)"),
          text("이다."),
        ],
        [text("정리하면 접선은 "), inlineMath("y = 2x - 1"), text("이다.")],
      ),
    ),
  },
  "parabola-tangent": {
    id: "parabola-tangent",
    title: "포물선의 접선",
    updatedAt: "2026-11-25T15:15:00+09:00",
    inBasket: false,
    content: doc(
      heading(2, "y = x² 위의 점 (2, 4)에서 접선 구하기"),
      paragraph(
        text("먼저 도함수로 접선의 기울기를 구한 뒤, 접점의 좌표를 대입한다."),
      ),
      heading(3, "풀이"),
      orderedList(
        [
          text("도함수는 "),
          inlineMath("2x"),
          text("이므로 "),
          inlineMath("x = 2"),
          text("에서 기울기는 4이다."),
        ],
        [
          inlineMath("y - 4 = 4(x - 2)"),
          text("를 정리하면 "),
          inlineMath("y = 4x - 4"),
          text("이다."),
        ],
      ),
    ),
  },
  "chain-rule": {
    id: "chain-rule",
    title: "연쇄법칙 예제",
    updatedAt: "2026-11-24T16:35:00+09:00",
    inBasket: false,
    content: doc(
      heading(2, "합성함수 미분하기"),
      paragraph(
        text(
          "안쪽 함수가 변하면 바깥쪽 함수의 입력도 변한다. 두 변화율을 곱하면 전체 함수의 변화율을 구할 수 있다.",
        ),
      ),
      blockMath("\\frac{dy}{dx} = \\frac{dy}{du} \\cdot \\frac{du}{dx}"),
      heading(3, "y = (2x + 1)³의 도함수"),
      orderedList(
        [
          inlineMath("u = 2x + 1"),
          text("로 두면 "),
          inlineMath("y = u^3"),
          text("이다."),
        ],
        [
          inlineMath("\\frac{dy}{du} = 3u^2"),
          text("이고 "),
          inlineMath("\\frac{du}{dx} = 2"),
          text("이다."),
        ],
        [
          text("두 값을 곱하면 "),
          inlineMath("\\frac{dy}{dx} = 6(2x + 1)^2"),
          text("이다."),
        ],
      ),
    ),
  },
  subjunctive: {
    id: "subjunctive",
    title: "가정법 과거",
    updatedAt: "2026-11-23T09:20:00+09:00",
    inBasket: true,
    content: doc(
      heading(2, "현재와 다른 상황 상상하기"),
      paragraph(
        text(
          "현재 사실과 다른 상황을 가정할 때 if절의 동사를 과거형으로 쓴다.",
        ),
      ),
      heading(3, "If I had more time, I would read more books."),
      orderedList(
        [text("if절에서 시간이 더 있다는 상황을 가정한다.")],
        [text("주절에서 그 상황이라면 할 일을 would로 나타낸다.")],
      ),
    ),
  },
  "weekly-memo": {
    id: "weekly-memo",
    title: "이번 주 공부 메모",
    updatedAt: "2026-11-22T17:00:00+09:00",
    inBasket: false,
    content: doc(
      heading(2, "이번 주 복습 순서"),
      paragraph(
        text(
          "지난주에 헷갈렸던 개념부터 다시 풀어 보고, 풀이를 말로 설명해 보자.",
        ),
      ),
      heading(3, "복습할 내용"),
      orderedList(
        [text("미분계수의 정의로 이차함수의 기울기 구하기")],
        [text("합성함수에서 안쪽 함수 찾기")],
        [text("가정법을 사용해 예문 세 개 만들기")],
      ),
    ),
  },
};

export const entries: NoteEntry[] = [
  {
    folder: "수학",
    expanded: true,
    children: [
      {
        folder: "미적분",
        expanded: true,
        children: [
          { noteId: "derivative" },
          {
            folder: "도함수의 활용",
            expanded: true,
            children: [
              {
                folder: "접선",
                expanded: true,
                children: [
                  { noteId: "tangent" },
                  {
                    folder: "연습 문제",
                    expanded: true,
                    children: [{ noteId: "parabola-tangent" }],
                  },
                ],
              },
            ],
          },
          { noteId: "chain-rule" },
        ],
      },
      { folder: "선형대수", children: [] },
    ],
  },
  { folder: "영어", children: [{ noteId: "subjunctive" }] },
  { noteId: "weekly-memo" },
];
