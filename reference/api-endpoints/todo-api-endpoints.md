# Todo API Endpoints

할 일 칸반 화면(`src/app/(main)/todos/_components/todos-view.tsx`)에 필요한 엔드포인트 명세.

**Base Path**: `/api/todos`

- 정렬 키 `position` 은 [fractional-indexing] 문자열이다. 같은 `state` 안에서 `position ASC` 로 정렬한다.
- 할 일 개수가 적은 기능이라 페이지네이션 없이 한 번에 전부 조회하고, 컬럼 분류(`groupTodos`)와 헤더 통계(`total`, `completed`)는 클라이언트가 계산한다.
- 모든 변경 요청은 클라이언트가 낙관적 업데이트(`useMutation`)로 먼저 반영하고, 실패하면 1번 쿼리를 무효화해 서버 상태로 되돌린다.

| #   | Method | Path                   | 용도                           |
| --- | ------ | ---------------------- | ------------------------------ |
| 1   | GET    | `/api/todos`           | 내 할 일 전체 조회             |
| 2   | POST   | `/api/todos`           | 할 일 생성 (지정한 컬럼 맨 끝) |
| 3   | PATCH  | `/api/todos/:id`       | 제목 / 설명 수정               |
| 4   | PATCH  | `/api/todos/:id/move`  | 상태 / 순서 변경               |
| 5   | DELETE | `/api/todos/:id`       | 할 일 한 개 삭제               |
| 6   | DELETE | `/api/todos/completed` | Complete 컬럼 비우기           |

> 라우트 등록 순서: `DELETE /api/todos/completed` 를 `DELETE /api/todos/:id` 보다 먼저 등록한다. (`completed` 가 `:id` 로 매칭되면 uuid 검증에서 400 이 난다)

## Common

```ts
export const SuccessReponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

/** DB 의 todo_state enum 과 같은 값 */
export const TodoStateSchema = z.enum(["TODO", "PROGRESS", "COMPLETE"]);

export const TodoIdParamSchema = z.object({
  id: z.uuid(),
});

export const TodoTitleSchema = z.string().trim().min(1);

/** 빈 문자열은 null 로 저장한다. (폼의 `description.trim() || null` 과 동일) */
export const TodoDescriptionSchema = z
  .string()
  .trim()
  .nullable()
  .transform((value) => value || null);

/** fractional-indexing 키 (base62) */
export const TodoPositionSchema = z
  .string()
  .min(1)
  .max(256)
  .regex(/^[0-9A-Za-z]+$/);

export const TodoSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  state: TodoStateSchema,
  position: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
```

## 1. GET /api/todos

로그인한 사용자의 할 일을 전부 조회한다. `MOCK_TODOS` 를 대체한다.

### Response

```ts
export const GetTodosResponseDataSchema = z.object({
  /** state, position, id 오름차순 */
  items: z.array(TodoSchema),
});

export const GetTodosResponse = SuccessReponseSchema.extend({
  data: GetTodosResponseDataSchema,
});
```

- 정렬: `state ASC, position ASC, id ASC` (`todos_user_id_state_position_idx` 인덱스 사용). `position` 이 겹쳐도 순서가 흔들리지 않도록 마지막에 `id` 를 둔다.

## 2. POST /api/todos

헤더 / 컬럼의 "할 일 추가" 로 지정한 컬럼(`state`) 맨 끝에 할 일을 만든다.

### Request

```ts
export const PostTodoRequestBodySchema = z.object({
  title: TodoTitleSchema,
  description: TodoDescriptionSchema.default(null),
  state: TodoStateSchema.default("TODO"),
});
```

### Response

```ts
export const PostTodoResponseDataSchema = TodoSchema;

export const PostTodoResponse = SuccessReponseSchema.extend({
  data: PostTodoResponseDataSchema,
});
```

- `position` 은 서버가 정한다: 같은 사용자·같은 `state` 의 가장 큰 `position` 을 조회해 `generateKeyBetween(last, null)`.
- 클라이언트는 `lastPosition` 으로 임시 카드를 먼저 그리고, 응답의 `id`, `position`, `createdAt`, `updatedAt` 으로 교체한다.

## 3. PATCH /api/todos/:id

할 일의 제목 / 설명을 수정한다. 상태·순서 변경은 4번을 사용한다.

### Path Parameter

```ts
TodoIdParamSchema;
```

### Request

```ts
export const PatchTodoRequestBodySchema = z
  .object({
    title: TodoTitleSchema.optional(),
    description: TodoDescriptionSchema.optional(),
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "수정할 항목이 없습니다.",
  });
```

### Response

```ts
export const PatchTodoResponseDataSchema = TodoSchema;

export const PatchTodoResponse = SuccessReponseSchema.extend({
  data: PatchTodoResponseDataSchema,
});
```

- 다른 사용자의 할 일이거나 존재하지 않으면 `404`.

## 4. PATCH /api/todos/:id/move

카드의 `state` 와 `position` 을 바꾼다. 두 경우 모두 이 엔드포인트를 쓴다.

- 드래그 앤 드롭: `commitMove` 가 돌려준 `moved` 의 `{ state, position }` (앞뒤 카드 사이 키)
- 메뉴의 "~(으)로 보내기": `sendTodoTo` 로 대상 컬럼 맨 끝에 붙인 카드의 `{ state, position }`

### Path Parameter

```ts
TodoIdParamSchema;
```

### Request

```ts
export const MoveTodoRequestBodySchema = z.object({
  state: TodoStateSchema,
  position: TodoPositionSchema,
});
```

### Response

```ts
export const MoveTodoResponseDataSchema = TodoSchema.pick({
  id: true,
  state: true,
  position: true,
  updatedAt: true,
});

export const MoveTodoResponse = SuccessReponseSchema.extend({
  data: MoveTodoResponseDataSchema,
});
```

- 카드 한 개만 갱신한다. 다른 카드의 `position` 은 건드리지 않는다.
- 다른 사용자의 할 일이거나 존재하지 않으면 `404`.
- 드롭 직후 같은 카드를 다시 옮길 수 있으므로, 클라이언트는 이 mutation 에 `scope: { id: "todo-move" }` 를 줘서 순서대로 보낸다.

## 5. DELETE /api/todos/:id

할 일 한 개를 삭제한다.

### Path Parameter

```ts
TodoIdParamSchema;
```

### Response

```ts
export const DeleteTodoResponseDataSchema = TodoIdParamSchema;

export const DeleteTodoResponse = SuccessReponseSchema.extend({
  data: DeleteTodoResponseDataSchema,
});
```

- `DELETE ... RETURNING id` 로 한 번에 처리한다.
- 다른 사용자의 할 일이거나 존재하지 않으면 `404`.

## 6. DELETE /api/todos/completed

`state = 'COMPLETE'` 인 할 일을 모두 삭제한다. (`ClearCompletedModal` 확인 후)

### Response

```ts
export const DeleteCompletedTodosResponseDataSchema = z.object({
  /** 삭제된 개수. 토스트의 "완료 항목 N개를 비웠어요" 에 사용 */
  deletedCount: z.number().int().nonnegative(),
});

export const DeleteCompletedTodosResponse = SuccessReponseSchema.extend({
  data: DeleteCompletedTodosResponseDataSchema,
});
```

- 삭제할 항목이 없어도 `200` 에 `deletedCount: 0` 을 돌려준다.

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
| 404    | 할 일이 없거나 다른 사용자의 것        |
