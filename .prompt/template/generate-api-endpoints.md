# Task

## Instructions

`reference/api-endpoints/endpoint-example.md` 내용 참고해서 `src/features/category/category.route.ts`에 있는 엔드포인트들 `reference/api-endpoints/category-api-endpoints.md`에 작성해주세요.

## CAUTION

스키마에서 `.openapi()` 부분은 작성하지 말아주세요.

**Base Path**: `/api/categories`

## Examle

```ts
export const SuccessReponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});
```

## 1. GET /api/wordbooks/dashboard

### Query Parameter

```ts
export const WordbookDashboardStatusFilterSchema = z.enum([
  "all",
  "new",
  "learning",
  "mastered",
  "due",
  "locked",
]);

export const WordbookDashboardSortSchema = z.enum([
  "newest",
  "oldest",
  "next-review",
]);

export const GetWordbooksDashboardQuerySchema = z.object({
  search: z.string().optional(),
  status: WordbookDashboardStatusFilterSchema.optional(),
  wordbookId: z.uuid().optional(),
  sort: WordbookDashboardSortSchema.optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).optional(),
});
```

### Response

```ts
export const WordbooksOverviewSchema = z.object({
  totalWords: z.number().int().nonnegative(),
  storageUsed: z.number().int().nonnegative(),
  storageLimit: z.number().int().positive(),
  tier: WordbooksSubscriptionTierSchema,
});

export const WordbookCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  wordCount: z.number(),
  isAll: z.boolean(),
});

export const WordbooksSummarySchema = z.object({
  totalWords: z.number().int().nonnegative(),
  addedThisWeek: z.number().int().nonnegative(),
  dueTodayCount: z.number().int().nonnegative(),
  priorityDueCount: z.number().int().nonnegative(),
  masteredWordsCount: z.number().int().nonnegative(),
});

export const WordbookCardSchema = z.object({
  id: z.uuid(),
  term: z.string(),
  phonetic: z.string(),
  meaning: z.string(),
  example: z.string().nullable(),
  wordbook: WordbookReferenceSchema,
  review: WordbookReviewSchema,
  access: WordbookAccessSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const CursorPageInfoSchema = z.object({
  nextCursor: z.string().nullable(),
  hasNext: z.boolean(),
});

export const GetWordbooksDashboardResponseDataSchema = z.object({
  overview: WordbooksOverviewSchema,
  categories: z.array(WordbookCategorySchema),
  summary: WordbooksSummarySchema,
  items: z.array(WordbookCardSchema),
  pageInfo: CursorPageInfoSchema,
});

export const GetWordbookDashboardResponse = SuccessReponseSchema.extend({
  data: GetWordbooksDashboardResponseDataSchema,
});
```

## 2. POST /api/wordbooks

### Request

```ts
export const PostWordbookRequestBodySchema = z.object({
  name: z.string().trim().min(1),
});
```

### Response

```ts
export const PostWordbookResponseDataSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  wordCount: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
});

export const PostWordbookResponse = SuccessReponseSchema.extend({
  data: PostWordbookResponseDataSchema,
});
```
