# Note API Endpoints

`src/app/(main)/notes/_components/notes-view.tsx` 화면에 필요한 엔드포인트 명세.

**Base Path**: `/api/notes`, `/api/folders`

- 노트(`notes`)와 폴더(`folders`)는 DB 테이블과 서버 feature(`src/server/features/notes`, `src/server/features/folders`)가 나뉘어 있으므로 경로도 나눈다.
- 클라이언트는 폴더를 이름 경로(`string[]`)로 다루지만, 서버는 `id` / `parentFolderId` 로 다룬다. 같은 부모 아래 폴더 이름은 겹치지 않아야 한다.

| #   | Method | Path                       | 용도                                         | 화면 동작                              |
| --- | ------ | -------------------------- | -------------------------------------------- | -------------------------------------- |
| 1   | GET    | `/api/notes/tree`          | 폴더 + 노트 요약 목록 조회 (탐색기 트리)     | 초기 로딩 (`tree`, `notes`)            |
| 2   | GET    | `/api/notes/:id`           | 노트 상세 조회 (본문 포함)                   | 노트 선택 (`NoteDetail`)               |
| 3   | POST   | `/api/notes`               | 노트 생성                                    | `handleCreateNote`                     |
| 4   | PATCH  | `/api/notes/:id`           | 노트 제목 / 본문 수정                        | `saveNote` (자동 저장, 탐색기 이름 변경) |
| 5   | PATCH  | `/api/notes/:id/basket`    | 복습 바구니 담기 / 빼기                      | `setInBasket`                          |
| 6   | PATCH  | `/api/notes/:id/move`      | 노트를 다른 폴더(또는 루트)로 이동           | `handleMove` (kind: note)              |
| 7   | DELETE | `/api/notes/:id`           | 노트 삭제                                    | `handleDelete` (kind: note)            |
| 8   | POST   | `/api/folders`             | 폴더 생성                                    | `handleCreateFolder`                   |
| 9   | PATCH  | `/api/folders/:id`         | 폴더 이름 변경                               | `handleRenameFolder`                   |
| 10  | PATCH  | `/api/folders/:id/move`    | 폴더를 다른 폴더(또는 루트)로 이동           | `handleMove` (kind: folder)            |
| 11  | DELETE | `/api/folders/:id`         | 폴더 삭제 (하위 폴더·노트 포함)              | `handleDelete` (kind: folder)          |

## Common

```ts
export const SuccessReponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

export const IdParamSchema = z.object({
  id: z.uuid(),
});

/** Tiptap 문서 JSON (`editor.getJSON()`). DB 의 notes.content(jsonb)에 그대로 저장한다. */
export const NoteContentSchema = z.looseObject({
  type: z.literal("doc"),
  content: z.array(z.record(z.string(), z.unknown())).optional(),
});

/** 빈 노트 본문. 새 노트를 만들 때 기본값으로 쓴다. */
export const EMPTY_NOTE_CONTENT = {
  type: "doc",
  content: [{ type: "paragraph" }],
} as const;

/** 탐색기에 필요한 노트 정보. 본문은 무거우므로 포함하지 않는다. */
export const NoteSummarySchema = z.object({
  id: z.uuid(),
  /** null 이면 루트 */
  folderId: z.uuid().nullable(),
  /** 빈 문자열 허용. 화면에서는 "제목 없음" 으로 표시한다. */
  title: z.string(),
  inBasket: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  lastReviewedAt: z.iso.datetime().nullable(),
});

export const NoteSchema = NoteSummarySchema.extend({
  content: NoteContentSchema,
});

export const FolderSchema = z.object({
  id: z.uuid(),
  /** null 이면 루트 */
  parentFolderId: z.uuid().nullable(),
  name: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

/** 앞뒤 공백 제거 후 1자 이상 */
const FolderNameSchema = z.string().trim().min(1);

/** 노트 제목. 새 노트는 빈 제목으로 만들어지므로 빈 문자열을 허용한다. */
const NoteTitleSchema = z.string().trim();
```

## 1. GET /api/notes/tree

탐색기 트리를 그리기 위한 전체 폴더와 노트 요약을 평탄한(flat) 목록으로 반환한다.
클라이언트가 `parentFolderId` / `folderId` 로 `NoteEntry[]` 트리를 조립한다. (정렬은 클라이언트의 `sortEntries` 가 담당하므로 서버 정렬 순서에 의존하지 않는다.)

### Response

```ts
export const GetNoteTreeResponseDataSchema = z.object({
  folders: z.array(FolderSchema),
  notes: z.array(NoteSummarySchema),
});

export const GetNoteTreeResponse = SuccessReponseSchema.extend({
  data: GetNoteTreeResponseDataSchema,
});
```

- 페이지네이션 없이 로그인 사용자의 폴더·노트를 모두 반환한다. (트리 전체가 있어야 이동·삭제 확인 창 등을 처리할 수 있음)

## 2. GET /api/notes/:id

### Path Parameter

```ts
IdParamSchema;
```

### Response

```ts
export const GetNoteResponse = SuccessReponseSchema.extend({
  data: NoteSchema,
});
```

- 다른 사용자의 노트이거나 존재하지 않으면 `404`.

## 3. POST /api/notes

`target` 폴더(루트면 `null`)에 노트를 만든다. 클라이언트는 응답의 `id` 로 노트를 선택하고 편집 모드로 연다. (`crypto.randomUUID()` 대체)

### Request

```ts
export const PostNoteRequestBodySchema = z.object({
  /** null 이면 루트 */
  folderId: z.uuid().nullable(),
  title: NoteTitleSchema.default(""),
  content: NoteContentSchema.default(EMPTY_NOTE_CONTENT),
});
```

### Response

```ts
export const PostNoteResponse = SuccessReponseSchema.extend({
  data: NoteSchema,
});
```

- 생성 시 `inBasket = false`, `lastReviewedAt = null`.
- `folderId` 가 다른 사용자의 폴더이거나 존재하지 않으면 `404`.

## 4. PATCH /api/notes/:id

상세 화면의 자동 저장(`useAutoSave`)과 탐색기의 노트 이름 변경에 함께 사용한다. 보낸 필드만 수정한다.

### Path Parameter

```ts
IdParamSchema;
```

### Request

```ts
export const PatchNoteRequestBodySchema = z
  .object({
    title: NoteTitleSchema,
    content: NoteContentSchema,
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, {
    message: "수정할 값이 없습니다.",
  });
```

### Response

```ts
/** 자동 저장마다 본문을 다시 내려받지 않도록 요약만 반환한다. */
export const PatchNoteResponse = SuccessReponseSchema.extend({
  data: NoteSummarySchema,
});
```

- `updatedAt` 을 갱신한다.
- 다른 사용자의 노트이거나 존재하지 않으면 `404`.

## 5. PATCH /api/notes/:id/basket

바구니 담기/빼기는 노트 내용 수정이 아니므로 `updatedAt` 을 갱신하지 않는다.
(`updatedAt` 컬럼에 `$onUpdate` 가 걸려 있으므로 `set({ inBasket, updatedAt: sql\`${notes.updatedAt}\` })` 처럼 기존 값을 명시한다.)

### Path Parameter

```ts
IdParamSchema;
```

### Request

```ts
export const PatchNoteBasketRequestBodySchema = z.object({
  inBasket: z.boolean(),
});
```

### Response

```ts
export const PatchNoteBasketResponseDataSchema = z.object({
  id: z.uuid(),
  inBasket: z.boolean(),
});

export const PatchNoteBasketResponse = SuccessReponseSchema.extend({
  data: PatchNoteBasketResponseDataSchema,
});
```

- 다른 사용자의 노트이거나 존재하지 않으면 `404`.

## 6. PATCH /api/notes/:id/move

노트를 다른 폴더(루트면 `null`)로 옮긴다. 위치 변경은 내용 수정이 아니므로 `updatedAt` 을 갱신하지 않는다. (5번과 같은 방식)

### Path Parameter

```ts
IdParamSchema;
```

### Request

```ts
export const PatchNoteMoveRequestBodySchema = z.object({
  /** null 이면 루트 */
  folderId: z.uuid().nullable(),
});
```

### Response

```ts
export const PatchNoteMoveResponseDataSchema = z.object({
  id: z.uuid(),
  folderId: z.uuid().nullable(),
});

export const PatchNoteMoveResponse = SuccessReponseSchema.extend({
  data: PatchNoteMoveResponseDataSchema,
});
```

- 노트 또는 대상 폴더가 다른 사용자의 것이거나 존재하지 않으면 `404`.
- 이미 같은 폴더에 있으면 아무것도 바꾸지 않고 성공으로 응답한다.

## 7. DELETE /api/notes/:id

### Path Parameter

```ts
IdParamSchema;
```

### Response

```ts
export const DeleteNoteResponseDataSchema = z.object({
  id: z.uuid(),
});

export const DeleteNoteResponse = SuccessReponseSchema.extend({
  data: DeleteNoteResponseDataSchema,
});
```

- 다른 사용자의 노트이거나 존재하지 않으면 `404`.

## 8. POST /api/folders

`target` 폴더(루트면 `null`) 안에 폴더를 만든다.
클라이언트가 `uniqueFolderName` 으로 "새 폴더", "새 폴더 2" … 처럼 겹치지 않는 이름을 정해서 보낸다.

### Request

```ts
export const PostFolderRequestBodySchema = z.object({
  /** null 이면 루트 */
  parentFolderId: z.uuid().nullable(),
  name: FolderNameSchema,
});
```

### Response

```ts
export const PostFolderResponse = SuccessReponseSchema.extend({
  data: FolderSchema,
});
```

- `parentFolderId` 가 다른 사용자의 폴더이거나 존재하지 않으면 `404`.
- 같은 부모 아래 같은 이름의 폴더가 있으면 `409`. (루트는 `parent_folder_id IS NULL` 로 비교한다.)

## 9. PATCH /api/folders/:id

### Path Parameter

```ts
IdParamSchema;
```

### Request

```ts
export const PatchFolderRequestBodySchema = z.object({
  name: FolderNameSchema,
});
```

### Response

```ts
export const PatchFolderResponse = SuccessReponseSchema.extend({
  data: FolderSchema,
});
```

- 다른 사용자의 폴더이거나 존재하지 않으면 `404`.
- 같은 부모 아래 같은 이름의 다른 폴더가 있으면 `409`. (자기 자신과 같은 이름은 허용)

## 10. PATCH /api/folders/:id/move

폴더를 하위 폴더·노트째로 다른 폴더(루트면 `null`) 아래로 옮긴다.

### Path Parameter

```ts
IdParamSchema;
```

### Request

```ts
export const PatchFolderMoveRequestBodySchema = z.object({
  /** null 이면 루트 */
  parentFolderId: z.uuid().nullable(),
});
```

### Response

```ts
export const PatchFolderMoveResponse = SuccessReponseSchema.extend({
  data: FolderSchema,
});
```

- 폴더 또는 대상 폴더가 다른 사용자의 것이거나 존재하지 않으면 `404`.
- 대상 폴더가 자기 자신이거나 자신의 하위 폴더이면 `400`. (순환 방지, 재귀 CTE 로 조상 경로를 확인)
- 대상 폴더 아래 같은 이름의 폴더가 있으면 `409`.
- 이미 같은 부모 아래 있으면 아무것도 바꾸지 않고 성공으로 응답한다.

## 11. DELETE /api/folders/:id

폴더를 지우면 FK `onDelete: cascade` 로 하위 폴더와 그 안의 노트가 함께 지워진다.

### Path Parameter

```ts
IdParamSchema;
```

### Response

```ts
export const DeleteFolderResponseDataSchema = z.object({
  id: z.uuid(),
  /** 함께 지워진 하위 폴더 id (자기 자신 제외) */
  deletedFolderIds: z.array(z.uuid()),
  /** 함께 지워진 노트 id. 클라이언트가 노트 상세 캐시를 비우고, 열린 노트가 지워졌는지 판단하는 데 쓴다. */
  deletedNoteIds: z.array(z.uuid()),
});

export const DeleteFolderResponse = SuccessReponseSchema.extend({
  data: DeleteFolderResponseDataSchema,
});
```

- 삭제 전에 재귀 CTE 로 하위 폴더·노트 id 를 모은 뒤 같은 트랜잭션에서 삭제한다.
- 다른 사용자의 폴더이거나 존재하지 않으면 `404`.

## Error Response

모든 엔드포인트의 실패 응답은 공통 `ErrorResponseSchema` 를 따른다.

```ts
export const ErrorResponseSchema = z.object({
  success: z.boolean(),
  code: z.string(),
  message: z.string(),
});
```

| Status | 상황                                                       |
| ------ | ---------------------------------------------------------- |
| 400    | 요청 검증 실패 (query / params / body), 폴더 순환 이동     |
| 401    | 로그인하지 않은 사용자                                     |
| 404    | 노트·폴더가 없거나 다른 사용자의 것                        |
| 409    | 같은 부모 폴더 아래 이름이 겹치는 폴더 (생성·이름 변경·이동) |
