# Review API Endpoints

복습 화면(`src/app/(main)/review/page.tsx`, `src/app/(main)/review/notes/[id]/page.tsx`)과 단어 플래시카드 화면(`src/app/(focus)/review/words/page.tsx`)에 필요한 엔드포인트 명세.

**Base Path**: `/api/reviews`

- 복습 대상은 `notes`, `words` 테이블의 `lastReviewedAt`, `inBasket`, `createdAt` 컬럼으로 조회한다. 별도 복습 테이블은 두지 않는다.
- 노트 본문은 기존 `GET /api/notes/:id` 로 조회한다. (`reference/api-endpoints/note-api-endpoints.md` 2번)

| #   | Method | Path                              | 용도                                   |
| --- | ------ | --------------------------------- | -------------------------------------- |
| 1   | GET    | `/api/reviews/notes`              | 조회 조건에 맞는 복습할 노트 목록 조회 |
| 2   | GET    | `/api/reviews/words`              | 조회 조건에 맞는 복습할 단어 목록 조회 |
| 3   | GET    | `/api/reviews/words/cards`        | 선택한 단어들의 플래시카드 조회        |
| 4   | POST   | `/api/reviews/notes/:id/complete` | 노트 복습 완료 처리                    |
| 5   | POST   | `/api/reviews/words/:id/complete` | 단어 한 개 복습 완료 처리              |

## Common

```ts
export const SuccessReponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

export const IdParamSchema = z.object({
  id: z.uuid(),
});

export const ReviewSourceSchema = z.enum([
  "oldest", // 오래된 순 (limit 개)
  "preset", // 프리셋
  "basket", // 복습 바구니 (inBasket = true)
]);

export const ReviewPresetSchema = z.enum([
  "week", // 이번 주에 추가한 단어 / 쓴 노트 (createdAt >= 이번 주 월요일 00:00)
  "never", // 한 번도 복습 안 함 (lastReviewedAt IS NULL)
  "month", // 한 달 넘게 복습 안 함 (lastReviewedAt < now - 1 month)
]);

/** 화면의 "조회 개수" select 값(3, 5, 10, 20)을 포함하도록 범위를 둔다. */
export const ReviewLimitSchema = z.coerce.number().int().min(1).max(50);

/** preset / basket 조회의 최대 반환 개수 */
export const REVIEW_LIST_MAX = 100;

/**
 * source 에 따라 필요한 쿼리가 다르므로 discriminated union 으로 검증한다.
 * 쿼리 키는 `useReview` 스토어 상태(source, preset, limit)와 동일하게 맞춘다.
 */
export const GetReviewListQuerySchema = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("oldest"),
    limit: ReviewLimitSchema.default(5),
  }),
  z.object({
    source: z.literal("preset"),
    preset: ReviewPresetSchema,
    /** "이번 주" 경계 계산용 IANA 타임존 */
    timezone: z.string().default("Asia/Seoul"),
  }),
  z.object({
    source: z.literal("basket"),
  }),
]);

export const ReviewNoteItemSchema = z.object({
  id: z.uuid(),
  /** 빈 문자열 허용. 화면에서는 "제목 없음" 으로 표시한다. */
  title: z.string(),
  /** 루트부터의 폴더 이름 경로. 빈 배열이면 루트 ("내 노트" 로 표시) */
  folderPath: z.array(z.string()),
  inBasket: z.boolean(),
  createdAt: z.iso.datetime(),
  lastReviewedAt: z.iso.datetime().nullable(),
});

export const ReviewWordItemSchema = z.object({
  id: z.uuid(),
  term: z.string(),
  meaning: z.string(),
  inBasket: z.boolean(),
  createdAt: z.iso.datetime(),
  lastReviewedAt: z.iso.datetime().nullable(),
});
```

플래시카드(`Cards`, `Flashcard`)는 `WordDto` 를 그대로 받으므로 3번 응답은 기존 `WordSchema`(`src/shared/schemas/words/common.schema.ts`)를 재사용한다.

### 정렬 / 필터 규칙 (1, 2번 공통)

`review-data.ts` 의 `getList` 와 동일하게 동작한다.

- 정렬: `lastReviewedAt ASC NULLS FIRST, createdAt ASC, id ASC` (복습한 적 없는 항목이 가장 먼저, 페이지마다 흔들리지 않도록 마지막에 `id`)
- `source=oldest`: 정렬 후 `limit` 개
- `source=basket`: `inBasket = true`
- `source=preset`
  - `week`: `createdAt >= date_trunc('week', now() AT TIME ZONE :timezone)` (월요일 시작)
  - `never`: `lastReviewedAt IS NULL`
  - `month`: `lastReviewedAt < now() - interval '1 month'` (`null` 은 제외)
- `preset`, `basket` 은 최대 `REVIEW_LIST_MAX` 개까지 반환한다.

## 1. GET /api/reviews/notes

### Query Parameter

```ts
GetReviewListQuerySchema;
```

### Response

```ts
export const GetReviewNotesResponseDataSchema = z.object({
  items: z.array(ReviewNoteItemSchema),
});

export const GetReviewNotesResponse = SuccessReponseSchema.extend({
  data: GetReviewNotesResponseDataSchema,
});
```

- `folderPath` 는 재귀 CTE 로 각 노트의 조상 폴더 이름을 모아 만든다.

## 2. GET /api/reviews/words

### Query Parameter

```ts
GetReviewListQuerySchema;
```

### Response

```ts
export const GetReviewWordsResponseDataSchema = z.object({
  items: z.array(ReviewWordItemSchema),
});

export const GetReviewWordsResponse = SuccessReponseSchema.extend({
  data: GetReviewWordsResponseDataSchema,
});
```

- 선택 상태(`selected`)는 조회 조건을 바꿔도 유지되므로, 하단 "선택 N개 보기" 칩의 `term` 은 클라이언트가 지금까지 받은 목록 캐시에서 찾는다.

## 3. GET /api/reviews/words/cards

복습 화면에서 선택한 단어(`/review/words?ids=a,b,c`)의 플래시카드를 조회한다. `WordSession` 의 `MOCK_WORDS` 조회를 대체한다.

### Query Parameter

```ts
/** ?ids=a,b,c 처럼 콤마로 구분해서 전달. 중복 제거 */
export const GetReviewWordCardsQuerySchema = z.object({
  ids: z
    .string()
    .transform((value) => value.split(",").filter(Boolean))
    .pipe(z.array(z.uuid()).min(1).max(REVIEW_LIST_MAX))
    .transform((ids) => [...new Set(ids)]),
});
```

### Response

```ts
export const GetReviewWordCardsResponseDataSchema = z.object({
  /** 요청한 ids 순서대로 반환 (`deck` 순서) */
  items: z.array(WordSchema),
});

export const GetReviewWordCardsResponse = SuccessReponseSchema.extend({
  data: GetReviewWordCardsResponseDataSchema,
});
```

- 다른 사용자의 단어이거나 이미 삭제된 단어는 `404` 대신 결과에서 제외한다. (선택 후 삭제된 경우를 허용)
- 결과가 비어 있으면 화면은 "선택한 단어가 없어요" 상태를 보여준다.

## 4. POST /api/reviews/notes/:id/complete

노트의 `lastReviewedAt` 을 현재 시각으로 갱신한다.
복습은 내용 수정이 아니므로 `updatedAt` 을 갱신하지 않는다. (`set({ lastReviewedAt: new Date(), updatedAt: sql\`${notes.updatedAt}\` })`)

### Path Parameter

```ts
IdParamSchema;
```

### Response

```ts
export const PostReviewNoteCompleteResponseDataSchema = z.object({
  id: z.uuid(),
  lastReviewedAt: z.iso.datetime(),
});

export const PostReviewNoteCompleteResponse = SuccessReponseSchema.extend({
  data: PostReviewNoteCompleteResponseDataSchema,
});
```

- 다른 사용자의 노트이거나 존재하지 않으면 `404`.
- 성공 후 클라이언트는 1번 목록 쿼리를 무효화하고 `/review` 로 이동한다.

## 5. POST /api/reviews/words/:id/complete

`Cards` 의 `advance` 는 카드를 넘길 때마다 해당 단어를 복습 처리하므로, 단어 한 개 단위로 `lastReviewedAt` 을 현재 시각으로 갱신한다.
중간에 화면을 나가도 이미 넘긴 카드까지는 복습 기록이 남는다. (4번과 같이 `updatedAt` 은 유지)

### Path Parameter

```ts
IdParamSchema;
```

### Response

```ts
export const PostReviewWordCompleteResponseDataSchema = z.object({
  id: z.uuid(),
  lastReviewedAt: z.iso.datetime(),
});

export const PostReviewWordCompleteResponse = SuccessReponseSchema.extend({
  data: PostReviewWordCompleteResponseDataSchema,
});
```

- 다른 사용자의 단어이거나 존재하지 않으면 `404`.
- 카드 넘김을 막지 않도록 클라이언트는 응답을 기다리지 않고 다음 카드로 넘어간다. 실패하면 토스트로 알린다.
- 세션이 끝나면 (마지막 카드 "복습 완료") 클라이언트는 2번 목록 쿼리를 무효화하고 선택(`selected`)을 비운다.

## Error Response

모든 엔드포인트의 실패 응답은 공통 `ErrorResponseSchema` 를 따른다.

```ts
export const ErrorResponseSchema = z.object({
  success: z.boolean(),
  code: z.string(),
  message: z.string(),
});
```

| Status | 상황                                   |
| ------ | -------------------------------------- |
| 400    | 요청 검증 실패 (query / params / body) |
| 401    | 로그인하지 않은 사용자                 |
| 404    | 노트·단어가 없거나 다른 사용자의 것    |
