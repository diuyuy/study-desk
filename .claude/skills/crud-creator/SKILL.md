---
name: crud-creator
description: This is the guideline to follow when implementing CRUD features. Use them when implementing CRUD functionality.
---

# crud-writer

## Instructions

1. 주어진 API 스펙을 참고해서 repository, service 함수와 hono의 router handler 구현해주세요.
2. `zValidator`를 사용해서 검증하고, `c.req.valid()`를 사용해 검증된 데이터를 가져와주세요.
3. 만약 사용자의 접근 권한을 확인할 필요가 있는 경우 `src/features/{feature}/guard/{feature}.guard.ts` 미들웨어를 사용해주세요.
   - 만약 `{feature}Guard()` 사용했을 경우, 대응하는 service 함수에서는 사용자 접근 권한을 확인할 필요가 없습니다.

4. 핸들러에서 반환할 때 데이터를 `createSuccessResponse()` 함수로 wrapping 해서 반환해주세요.
5. DB 인스턴스는 PostgreSQL 기반 drizzle-orm DB 인스턴스 입니다. drizzle-orm의 SQL like 문법으로 모든 쿼리 작성해주세요.
6. DB 호출 과정에서 발생한 error는 `globalExceptionHandler`에서 처리하기 때문에 따로 처리하지 않아도 됩니다.
7. 테스트 코드는 우선 작성하지 말아주세요.

## Examples

### Example 1

```ts
//repository.ts
export const insertOrganization = async (
  db: DBType,
  dto: CreateOrganizationDto,
) => {
  const [newOrganization] = await db
    .insert(organizations)
    .values({
      companyName: dto.companyName,
      companyPhone: dto.companyPhone,
      note: dto.note,
    })
    .returning();

  return newOrganization ?? null;
};

// service.ts
import * as organizationRespository from "../repositories/organization.repository.ts";

export const createOrganization = async (
  db: DBType,
  dto: CreateOrganizationDto,
) => {
  const newOrganization = await organizationRespository.insertOrganization(db, {
    ...dto,
    companyPhone: dto.companyPhone
      ? formatKoreanPhoneNumber(dto.companyPhone)
      : dto.companyPhone,
  });

  if (!newOrganization) {
    throw new CommonHttpException(RESPONSE_STATUS.INTERNAL_SERVER_ERROR);
  }

  return mapOrganization(newOrganization);
};

// route.ts
organizationAdminRoute.post(
  "/",
  zValidator("json", CreateOrganizationRequestSchema, zodValidationHook),
  organizationGuard,
  async (c) => {
    const dto = c.req.valid("json");
    const db = c.get("db");

    const result = await organizationService.createOrganization(db, dto);

    return c.json(
      createSuccessResponse(RESPONSE_STATUS.ORGANIZATION_CREATED, result),
      201,
    );
  },
);
```

### Example 2

```ts
// route.ts
conversationRoute.patch(
  "/:conversationId",
  zValidator("param", ConversationParamSchema, zodValidationHook),
  zValidator("json", UpdateConversationSchema, zodValidationHook),
  conversationGuard,
  async (c) => {
    const { conversationId } = c.req.valid("param");
    const updateConversationDto = c.req.valid("json");
    const db = c.get("db");

    await conversationService.updateConversationTitle(
      db,
      conversationId,
      updateConversationDto,
    );

    return c.json(createSuccessResponse(RESPONSE_STATUS.OK), 200);
  },
);
```
