export type StudyNote = {
  title: string;
  updated: string;
  heading: string;
  paragraph: string;
  example: string;
  steps: string[];
  formula?: { left: string; numerator: string; denominator: string };
};

export const derivative: StudyNote = {
  title: "미분계수의 정의",
  updated: "11월 25일 오후 2:10",
  heading: "평균변화율에서 미분계수로",
  paragraph: "곡선 위의 두 점을 잇는 직선의 기울기는 그 구간의 평균변화율이다. 두 점 사이의 가로 거리 h를 0에 가깝게 줄여 보자. 기울기가 하나의 값에 가까워지면 그 값이 바로 x = a에서의 미분계수다.",
  formula: { left: "f′(a)", numerator: "f(a + h) − f(a)", denominator: "h" },
  example: "f(x) = x²일 때, x = 3에서의 기울기",
  steps: [
    "정의에 대입하면 평균변화율은 ((3 + h)² − 9) / h 이다.",
    "분자를 전개하고 h로 나누면 6 + h가 남는다.",
    "h가 0에 가까워질 때 기울기는 6에 가까워진다.",
  ],
};

type Entry = { note: StudyNote } | { folder: string; children: Entry[]; expanded?: boolean };

export const entries: Entry[] = [
  { folder: "수학", expanded: true, children: [
    { folder: "미적분", expanded: true, children: [
      { note: derivative },
      { folder: "도함수의 활용", expanded: true, children: [
        { folder: "접선", expanded: true, children: [
          { note: {
            title: "접선의 방정식", updated: "11월 25일 오후 3:00",
            heading: "한 점과 기울기로 직선 구하기", paragraph: "접점의 좌표와 그 점에서의 미분계수를 알면 접선의 방정식을 구할 수 있다.",
            example: "접점이 (1, 1)이고 기울기가 2인 경우",
            steps: ["점과 기울기를 대입하면 y − 1 = 2(x − 1)이다.", "정리하면 접선은 y = 2x − 1이다."],
          } },
          { folder: "연습 문제", expanded: true, children: [
            { note: {
              title: "포물선의 접선", updated: "11월 25일 오후 3:15",
              heading: "y = x² 위의 점 (2, 4)에서 접선 구하기", paragraph: "먼저 도함수로 접선의 기울기를 구한 뒤, 접점의 좌표를 대입한다.",
              example: "풀이",
              steps: ["도함수는 2x이므로 x = 2에서 기울기는 4이다.", "y − 4 = 4(x − 2)를 정리하면 y = 4x − 4이다."],
            } },
          ] },
        ] },
      ] },
      { note: {
        title: "연쇄법칙 예제", updated: "11월 24일 오후 4:35",
        heading: "합성함수 미분하기", paragraph: "안쪽 함수가 변하면 바깥쪽 함수의 입력도 변한다. 두 변화율을 곱하면 전체 함수의 변화율을 구할 수 있다.",
        example: "y = (2x + 1)³의 도함수",
        steps: ["u = 2x + 1로 두면 y = u³이다.", "dy/du = 3u²이고 du/dx = 2이다.", "두 값을 곱하면 dy/dx = 6(2x + 1)²이다."],
      } },
    ] },
    { folder: "선형대수", children: [] },
  ] },
  { folder: "영어", children: [{ note: {
    title: "가정법 과거", updated: "11월 23일 오전 9:20",
    heading: "현재와 다른 상황 상상하기", paragraph: "현재 사실과 다른 상황을 가정할 때 if절의 동사를 과거형으로 쓴다.",
    example: "If I had more time, I would read more books.",
    steps: ["if절에서 시간이 더 있다는 상황을 가정한다.", "주절에서 그 상황이라면 할 일을 would로 나타낸다."],
  } }] },
  { note: {
    title: "이번 주 공부 메모", updated: "11월 22일 오후 5:00",
    heading: "이번 주 복습 순서", paragraph: "지난주에 헷갈렸던 개념부터 다시 풀어 보고, 풀이를 말로 설명해 보자.",
    example: "복습할 내용", steps: ["미분계수의 정의로 이차함수의 기울기 구하기", "합성함수에서 안쪽 함수 찾기", "가정법을 사용해 예문 세 개 만들기"],
  } },
];
