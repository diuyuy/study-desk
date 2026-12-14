# Word API Endpoints

`src/app/(main)/words/_components/words-view.tsx` 화면에 필요한 엔드포인트 명세.

**Base Path**: `/api/words`

| #   | Method | Path                    | 용도                                          |
| --- | ------ | ----------------------- | --------------------------------------------- |
| 1   | GET    | `/api/words`            | 단어 목록 조회 (검색·태그·정렬, 페이지네이션) |
| 2   | GET    | `/api/words/tags`       | 태그 목록 조회 (사용 빈도순)                  |
| 3   | POST   | `/api/words`            | 단어 추가                                     |
| 4   | PATCH  | `/api/words/:id`        | 단어 수정                                     |
| 5   | PATCH  | `/api/words/:id/basket` | 바구니 담기 / 빼기                            |
| 6   | DELETE | `/api/words/:id`        | 단어 삭제                                     |

## Common

```ts
export const SuccessReponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

export const PageInfoSchema = z.object({
  /** 1부터 시작 */
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
});

export const WordIdParamSchema = z.object({
  id: z.uuid(),
});

export const WordSchema = z.object({
  id: z.uuid(),
  term: z.string(),
  pronunciation: z.string().nullable(),
  meaning: z.string(),
  note: z.string().nullable(),
  tags: z.array(z.string()),
  inBasket: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  lastReviewedAt: z.iso.datetime().nullable(),
});
```

## 1. GET /api/words

검색어(`q`)는 `term`, `meaning` 에서 부분 일치(대소문자 무시)로 찾고, 태그(`tag`)는 하나라도 포함하면 통과한다(OR).
쿼리 키는 `useWordFilters` 의 URL 쿼리(`?q=&tag=&tag=&sort=&page=`)와 동일하게 맞춰서 그대로 전달할 수 있게 한다.

### Query Parameter

```ts
export const WordSortSchema = z.enum([
  "recent", // 최근 추가순 (createdAt desc)
  "updated", // 최근 수정순 (updatedAt desc)
  "alpha", // A → Z (term asc)
  "recommended", // 복습 추천 순 (아래 정렬 규칙 참고)
  "review", // 복습 오래된 순 (lastReviewedAt asc, null 이 가장 먼저)
]);

/** ?tag=a&tag=b 처럼 반복 키로 전달. 값이 하나면 string 으로 들어오므로 배열로 정규화한다. */
const RepeatedQuerySchema = z.preprocess(
  (value) =>
    value === undefined ? undefined : Array.isArray(value) ? value : [value],
  z.array(z.string().trim().min(1)),
);

export const GetWordsQuerySchema = z.object({
  q: z.string().trim().optional(),
  tag: RepeatedQuerySchema.optional(),
  sort: WordSortSchema.default("recent"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
});
```

### Response

```ts
export const GetWordsResponseDataSchema = z.object({
  /** 필터와 무관한 전체 단어 수 (헤더 total, 빈 상태 판단) */
  totalCount: z.number().int().nonnegative(),
  /** 현재 필터(q, tag)에 일치하는 단어 수 (헤더 matched) */
  matchedCount: z.number().int().nonnegative(),
  items: z.array(WordSchema),
  pageInfo: PageInfoSchema,
});

export const GetWordsResponse = SuccessReponseSchema.extend({
  data: GetWordsResponseDataSchema,
});
```

- offset 기반 페이지네이션이다. (`OFFSET (page - 1) * limit`)
- 정렬 기준 값이 같은 행이 페이지마다 흔들리지 않도록 마지막 정렬 키로 `id` 를 추가한다.
- `sort=recommended` 는 복습 화면의 추천과 같은 순서다: `경과 일수 / max(intervalDays, 1)` 내림차순(복습 이력이 없으면 1) → `easeFactor ASC NULLS LAST` → `createdAt ASC` → `id ASC`.
- `totalPages = ceil(matchedCount / limit)`. `page` 가 `totalPages` 를 넘으면 빈 `items` 를 반환한다.
- 검색 조건(`q`, `tag`, `sort`)이 바뀌면 클라이언트는 `page=1` 부터 다시 요청한다.

## 2. GET /api/words/tags

툴바의 태그 필터와 폼의 태그 자동완성에 사용한다. 사용 빈도가 높은 순, 같으면 이름순(`ko` 로케일)으로 정렬한다.

### Response

```ts
export const WordTagSchema = z.object({
  name: z.string(),
  wordCount: z.number().int().positive(),
});

export const GetWordTagsResponseDataSchema = z.object({
  items: z.array(WordTagSchema),
});

export const GetWordTagsResponse = SuccessReponseSchema.extend({
  data: GetWordTagsResponseDataSchema,
});
```

## 3. POST /api/words

### Request

```ts
/** 빈 문자열은 null 로 저장한다 */
const OptionalTextSchema = z
  .string()
  .trim()
  .nullish()
  .transform((value) => value || null);

/** 앞뒤 공백 제거 후 중복 제거 */
const WordTagsSchema = z
  .array(z.string().trim().min(1))
  .transform((tags) => [...new Set(tags)]);

const WordInputBaseSchema = z.object({
  term: z.string().trim().min(1),
  pronunciation: OptionalTextSchema,
  meaning: z.string().trim().min(1),
  note: OptionalTextSchema,
  tags: WordTagsSchema,
});

export const PostWordRequestBodySchema = WordInputBaseSchema.extend({
  tags: WordTagsSchema.default([]),
});
```

### Response

```ts
export const PostWordResponse = SuccessReponseSchema.extend({
  data: WordSchema,
});
```

- 생성 시 `inBasket = false`, `lastReviewedAt = null`.

## 4. PATCH /api/words/:id

### Path Parameter

```ts
WordIdParamSchema;
```

### Request

```ts
/** default 가 없는 base 에서 파생해서, tags 를 보내지 않은 요청이 태그를 비우지 않게 한다 */
export const PatchWordRequestBodySchema = WordInputBaseSchema.partial().refine(
  (body) => Object.keys(body).length > 0,
  { message: "수정할 값이 없습니다." },
);
```

### Response

```ts
export const PatchWordResponse = SuccessReponseSchema.extend({
  data: WordSchema,
});
```

- `updatedAt` 을 갱신한다.
- 다른 사용자의 단어이거나 존재하지 않으면 `404`.

## 5. PATCH /api/words/:id/basket

바구니 담기/빼기는 단어 내용 수정이 아니므로 `updatedAt` 을 갱신하지 않는다. (`updated` 정렬에 영향을 주지 않도록 별도 엔드포인트로 분리)

### Path Parameter

```ts
WordIdParamSchema;
```

### Request

```ts
export const PatchWordBasketRequestBodySchema = z.object({
  inBasket: z.boolean(),
});
```

### Response

```ts
export const PatchWordBasketResponseDataSchema = z.object({
  id: z.uuid(),
  inBasket: z.boolean(),
});

export const PatchWordBasketResponse = SuccessReponseSchema.extend({
  data: PatchWordBasketResponseDataSchema,
});
```

## 6. DELETE /api/words/:id

### Path Parameter

```ts
WordIdParamSchema;
```

### Response

```ts
export const DeleteWordResponseDataSchema = z.object({
  id: z.uuid(),
});

export const DeleteWordResponse = SuccessReponseSchema.extend({
  data: DeleteWordResponseDataSchema,
});
```

- 다른 사용자의 단어이거나 존재하지 않으면 `404`.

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
| 404    | 단어가 없거나 다른 사용자의 단어       |
