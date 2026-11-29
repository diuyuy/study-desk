export const RESPONSE_STATUS = {
  OK: {
    status: 200,
    code: "OK",
    message: "요청이 성공적으로 처리되었습니다.",
    description: "요청 성공",
  },

  // 201

  CREATED: {
    status: 201,
    code: "CREATED",
    message: "객체가 성공적으로 생성되었습니다.",
    description: "객체 생성 성공",
  },

  // 400
  BAD_REQUEST: {
    status: 400,
    code: "BAD_REQUEST",
    message: "잘못된 요청입니다.",
    description: "잘못된 요청",
  },

  INVALID_REQUEST_FORMAT: {
    status: 400,
    code: "INVALID_REQUEST_FORMAT",
    message: "잘못된 요청 형식입니다.",
    description: "잘못된 요청 형식",
  },

  // 401
  INVALID_SESSION: {
    status: 401,
    code: "INVALID_SESSION",
    message: "인증되지 않은 요청입니다.",
    description: "인증 실패",
  },

  // 403
  FORBIDDEN: {
    status: 403,
    code: "FORBIDDEN",
    message: "권한이 없는 요청입니다.",
    description: "권한 없음",
  },

  ACCESS_NOTE_DENIED: {
    status: 403,
    code: "ACCESS_NOTE_DENIED",
    message: "해당 노트에 접근할 권한이 없습니다.",
    description: "해당 노트에 접근할 권한이 없음",
  },

  ACCESS_TODO_ITEM_DENIED: {
    status: 403,
    code: "ACCESS_TODO_ITEM_DENIED",
    message: "해당 todo 항목에 접근할 권한이 없습니다.",
    description: "해당 todo 항목에 접근할 권한이 없음",
  },

  // 404
  NOT_FOUND: {
    status: 404,
    code: "NOT_FOUND",
    message: "요청한 리소스를 찾을 수 없습니다.",
    description: "리소스 없음",
  },

  USER_NOT_FOUND: {
    status: 404,
    code: "USER_NOT_FOUND",
    message: "존재하지 않는 사용자입니다.",
    description: "존재하지 사용자",
  },

  SESSION_NOT_FOUND: {
    status: 404,
    code: "SESSION_NOT_FOUND",
    message: "존재하지 않는 세션입니다.",
    description: "존재하지 세션",
  },

  API_NOT_FOUND: {
    status: 404,
    code: "API_NOT_FOUND",
    message: "존재하지 않는 API endpoint 입니다.",
    description: "존재하지 API endpoint",
  },

  WORD_NOT_FOUND: {
    status: 404,
    code: "WORD_NOT_FOUND",
    message: "존재하지 않는 단어 입니다.",
    description: "존재하지 단어",
  },

  NOTE_NOT_FOUND: {
    status: 404,
    code: "NOTE_NOT_FOUND",
    message: "존재하지 않는 노트 입니다.",
    description: "존재하지 노트",
  },

  TODO_ITEM_NOT_FOUND: {
    status: 404,
    code: "TODO_ITEM_NOT_FOUND",
    message: "존재하지 않는 todo 항목 입니다.",
    description: "존재하지 todo 항목",
  },

  // 409
  ALREADY_EXISTS: {
    status: 409,
    code: "ALREADY_EXISTS",
    message: "이미 존재하는 객체입니다.",
    description: "이미 존재하는 객체",
  },

  FOLDER_ALREADY_EXISTS: {
    status: 409,
    code: "FOLDER_ALREADY_EXISTS",
    message: "이미 존재하는 폴더입니다.",
    description: "이미 존재하는 폴더",
  },

  // 500
  INTERNAL_SERVER_ERROR: {
    status: 500,
    code: "INTERNAL_SERVER_ERROR",
    message: "서버 오류가 발생했습니다.",
    description: "서버 오류",
  },
} as const;
