/**
 * 단어 화면 UI 작업용 mock 데이터.
 * API 연동 시 Word 타입은 서버 응답 스키마로 교체한다.
 * (note 는 DB 에서 jsonb — Tiptap 도입 전까지는 평문 문자열로 다룬다)
 */
export type Word = {
  id: string;
  term: string;
  pronunciation: string | null;
  meaning: string;
  note: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  lastReviewedAt: string | null;
};

export type WordInput = Pick<
  Word,
  "term" | "pronunciation" | "meaning" | "note" | "tags"
>;

export const MOCK_WORDS: Word[] = [
  {
    id: "w-01",
    term: "serendipity",
    pronunciation: "/ˌserənˈdɪpəti/",
    meaning: "뜻밖의 행운, 우연히 좋은 것을 발견하는 일",
    note: "Finding this café was pure serendipity.\n→ 어원: 페르시아 동화 'The Three Princes of Serendip'",
    tags: ["명사", "TOEFL"],
    createdAt: "2026-11-24T03:00:00Z",
    updatedAt: "2026-11-24T03:00:00Z",
    lastReviewedAt: null,
  },
  {
    id: "w-02",
    term: "give up on",
    pronunciation: null,
    meaning: "~을 단념하다, 포기하다",
    note: "Don't give up on your dreams.\ngive up (목적어 없이) vs give up on (대상)",
    tags: ["숙어", "일상"],
    createdAt: "2026-11-23T03:00:00Z",
    updatedAt: "2026-11-23T05:00:00Z",
    lastReviewedAt: "2026-11-24T03:00:00Z",
  },
  {
    id: "w-03",
    term: "ubiquitous",
    pronunciation: "/juːˈbɪkwɪtəs/",
    meaning: "어디에나 있는, 아주 흔한",
    note: "Smartphones have become ubiquitous.",
    tags: ["형용사", "TOEFL"],
    createdAt: "2026-11-22T03:00:00Z",
    updatedAt: "2026-11-22T03:00:00Z",
    lastReviewedAt: "2026-11-23T03:00:00Z",
  },
  {
    id: "w-04",
    term: "take into account",
    pronunciation: null,
    meaning: "~을 고려하다, 참작하다",
    note: "= consider, take ~ into consideration",
    tags: ["숙어", "TOEIC"],
    createdAt: "2026-11-21T03:00:00Z",
    updatedAt: "2026-11-21T03:00:00Z",
    lastReviewedAt: "2026-11-21T03:00:00Z",
  },
  {
    id: "w-05",
    term: "meticulous",
    pronunciation: "/məˈtɪkjələs/",
    meaning: "꼼꼼한, 세심한",
    note: null,
    tags: ["형용사"],
    createdAt: "2026-11-20T03:00:00Z",
    updatedAt: "2026-11-22T03:00:00Z",
    lastReviewedAt: "2026-11-20T03:00:00Z",
  },
  {
    id: "w-06",
    term: "procrastinate",
    pronunciation: "/prəˈkræstɪneɪt/",
    meaning: "(해야 할 일을) 미루다, 꾸물거리다",
    note: "pro(앞으로) + crastinus(내일의)\n→ 내일로 미루다",
    tags: ["동사", "일상"],
    createdAt: "2026-11-18T03:00:00Z",
    updatedAt: "2026-11-18T03:00:00Z",
    lastReviewedAt: null,
  },
  {
    id: "w-07",
    term: "comply with",
    pronunciation: null,
    meaning: "(규칙·명령 등을) 따르다, 준수하다",
    note: "All employees must comply with the safety regulations.",
    tags: ["숙어", "TOEIC"],
    createdAt: "2026-11-17T03:00:00Z",
    updatedAt: "2026-11-17T03:00:00Z",
    lastReviewedAt: "2026-11-19T03:00:00Z",
  },
  {
    id: "w-08",
    term: "ephemeral",
    pronunciation: "/ɪˈfemərəl/",
    meaning: "수명이 짧은, 순식간의, 덧없는",
    note: "Fame in the age of social media is ephemeral.",
    tags: ["형용사", "TOEFL"],
    createdAt: "2026-11-15T03:00:00Z",
    updatedAt: "2026-11-15T03:00:00Z",
    lastReviewedAt: "2026-11-16T03:00:00Z",
  },
  {
    id: "w-09",
    term: "alleviate",
    pronunciation: "/əˈliːvieɪt/",
    meaning: "(고통·문제 등을) 완화하다, 덜다",
    note: "= relieve, ease",
    tags: ["동사", "TOEIC"],
    createdAt: "2026-11-13T03:00:00Z",
    updatedAt: "2026-11-13T03:00:00Z",
    lastReviewedAt: "2026-11-14T03:00:00Z",
  },
  {
    id: "w-10",
    term: "be fed up with",
    pronunciation: null,
    meaning: "~에 진저리가 나다, 질리다",
    note: "I'm fed up with this weather.",
    tags: ["숙어", "일상"],
    createdAt: "2026-11-11T03:00:00Z",
    updatedAt: "2026-11-11T03:00:00Z",
    lastReviewedAt: null,
  },
  {
    id: "w-11",
    term: "resilient",
    pronunciation: "/rɪˈzɪliənt/",
    meaning: "회복력 있는, 탄력 있는",
    note: "Children are often more resilient than adults.",
    tags: ["형용사"],
    createdAt: "2026-11-09T03:00:00Z",
    updatedAt: "2026-11-12T03:00:00Z",
    lastReviewedAt: "2026-11-12T03:00:00Z",
  },
  {
    id: "w-12",
    term: "facilitate",
    pronunciation: "/fəˈsɪlɪteɪt/",
    meaning: "용이하게 하다, 촉진하다",
    note: null,
    tags: ["동사", "TOEIC"],
    createdAt: "2026-11-07T03:00:00Z",
    updatedAt: "2026-11-07T03:00:00Z",
    lastReviewedAt: "2026-11-08T03:00:00Z",
  },
  {
    id: "w-13",
    term: "run out of",
    pronunciation: null,
    meaning: "~이 다 떨어지다, 바닥나다",
    note: "We've run out of milk.",
    tags: ["숙어", "일상"],
    createdAt: "2026-11-05T03:00:00Z",
    updatedAt: "2026-11-05T03:00:00Z",
    lastReviewedAt: "2026-11-06T03:00:00Z",
  },
  {
    id: "w-14",
    term: "inevitable",
    pronunciation: "/ɪnˈevɪtəbl/",
    meaning: "피할 수 없는, 필연적인",
    note: "Change is inevitable.",
    tags: ["형용사", "TOEIC"],
    createdAt: "2026-11-03T03:00:00Z",
    updatedAt: "2026-11-03T03:00:00Z",
    lastReviewedAt: null,
  },
  {
    id: "w-15",
    term: "scrutinize",
    pronunciation: "/ˈskruːtənaɪz/",
    meaning: "면밀히 조사하다, 세심히 살피다",
    note: null,
    tags: ["동사", "TOEFL"],
    createdAt: "2026-11-01T03:00:00Z",
    updatedAt: "2026-11-01T03:00:00Z",
    lastReviewedAt: "2026-11-02T03:00:00Z",
  },
];
