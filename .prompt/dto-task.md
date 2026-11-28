# Task

## Instructions

`reference/api-endpoints/note-api-endpoints.md` 내용 참고해서 folder 엔드포인트에 필요한 스키마를 `src/server/features/folders/schemas/요.

**요구사항:**

1. 여러 엔드포인트에서 공통적으로 사용되는 스키마는 `src/server/features/folders/schemas/common.schema.ts` 에 정의해주세요. 없을 시 생략해주세요.
2. 각 엔드포인트 별로 별도의 파일에 스키마를 정의해주세요. (예: create-word.schema.ts)
3. 작성된 스키마 및 타입을 export 하는 `index.ts` 파일 만들어주세요.
4. Naming Convenstion:
   - 요청 스키마 예시: `CreateWordRequestSchema`, `WordParamSchema`
   - 응답 스키마 예시: `GetWordsResponseSchema`
   - 요청 타입 예시: `CreateWordRequestDto`
   - 응답 타입 예시: `GetWordsResponseDto`
5. 요청 스키마에서 만약 `string()` 타입일 시, `string()`의 `max()` 값이 명시되어 있지 않으면 `max(100000)`으로 설정해주세요.
