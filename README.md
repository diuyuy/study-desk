# Study Desk

> 단어 암기, 노트 정리, 할 일 관리를 한 곳에서 할 수 있는 학습 노트 앱

![alt text](reference/screenshots/image.png)

- **개발 기간**: 2026.11.26 – 2026.11.30
- **개발 인원**: 1인 (기획 · 디자인 · 프론트엔드 · 백엔드 · 배포)

<br />

## 프로젝트 소개

Study Desk는 **학습에 필요한 세 가지 도구(단어장, 노트, 칸반 보드)와 복습 기능을 하나로 합친** 개인용 학습 앱입니다.

데스크톱과 모바일 환경을 모두 지원합니다.

<br />

## 주요 기능

### 1. 단어 학습

- 단어(숙어), 발음, 뜻, 필기, 태그로 단어를 등록 · 수정 · 삭제
- 키워드 검색, 태그 필터, 정렬, 페이지네이션
- 플래시카드 복습: 앞면(단어 · 발음) / 뒷면(뜻 · 필기)을 뒤집으며 암기하고,
  `모름` / `어려움` / `알맞음` / `쉬움` 4단계로 기억 정도를 평가 (버튼마다 다음 권장 복습 시점 표시)

### 2. 노트

- Tiptap 기반 리치 텍스트 에디터: Markdown 문법, 표, KaTeX 수식 입력 지원
- Markdown 붙여넣기 변환, Markdown 파일로 내보내기
- 목차(TOC) 자동 생성
- 입력 내용 자동 저장 (디바운스 + 화면 이동 시 즉시 저장)
- 깊이 제한 없는 폴더 트리: 드래그 앤 드롭으로 노트와 폴더 이동, 이름 변경, 삭제

### 3. 복습

**공통 (단어 · 노트)**

- 오래 복습하지 않은 순, 프리셋(이번 주에 추가 · 복습한 적 없음 · 한 달 이상 지남)으로 목록 조회
- 복습할 항목을 **복습 바구니**에 담아 따로 모아 볼 수 있음
- 복습을 마치면 마지막 복습일이 갱신됨

**단어: SM-2 기반 추천 복습**

- 단어마다 평가 결과로 기억 상태(난이도 계수 · 복습 간격)를 계산해 저장
- 복습 시기가 많이 지난 단어부터, 같으면 어려운 단어부터 추천 목록 제공
- 모든 평가를 이력으로 남겨 상태가 어떻게 바뀌었는지 추적 가능

### 4. 할 일 (칸반 보드)

- `Todo` / `In Progress` / `Complete` 3단계 칸반 보드
- **드래그 앤 드롭**으로 상태와 순서 변경
- 완료된 항목 한 번에 정리

### 5. 공통

- 이메일 · 비밀번호 회원가입, Google 소셜 로그인
- 라이트 / 다크 테마
- 반응형 레이아웃 (데스크톱 사이드바 / 모바일 하단 탭 바)

<br />

## 기술 스택

| 구분         | 기술                                          |
| ------------ | --------------------------------------------- |
| Framework    | Next.js 16 (App Router), React 19, TypeScript |
| API Server   | Hono (Next.js Route Handler 위에서 동작)      |
| Database     | PostgreSQL 18, Drizzle ORM (v1)               |
| Auth         | Better Auth (이메일 · 비밀번호, Google OAuth) |
| Validation   | Zod (클라이언트와 서버가 스키마 공유)         |
| Server State | TanStack Query                                |
| Client State | Zustand                                       |
| Editor       | Tiptap, KaTeX                                 |
| Drag & Drop  | dnd-kit, fractional-indexing                  |
| Styling      | Tailwind CSS 4                                |
| Logging      | pino                                          |

<br />

## 아키텍처

```
┌─────────────────────────── Next.js ────────────────────────────┐
│                                                                │
│  App Router (React)                  /api/[...route]           │
│  ┌──────────────────────┐           ┌──────────────────────┐   │
│  │ Page / Component     │           │ Hono App             │   │
│  │   ↓                  │   fetch   │  Middleware          │   │
│  │ TanStack Query Hook  │ ────────▶ │  (DB · Auth          │   │
│  │   ↓                  │           │   · Session)         │   │
│  │ API Client           │           │   ↓                  │   │
│  └──────────────────────┘           │  Route → Guard       │   │
│             ▲                       │   → Service          │   │
│             │  shared/schemas (Zod) │   → Repository       │   │
│             └───────────────────────┤                      │   │
│                                     └──────────┬───────────┘   │
└────────────────────────────────────────────────┼───────────────┘
                                                 ▼
                                    PostgreSQL (Drizzle ORM)
```

- Hono를 Next.js Route Handler에 올려서 프론트엔드와 백엔드를 하나의 앱으로 배포합니다.
- 서버는 `Route → Guard → Service → Repository` 계층으로 나눠 책임을 분리했습니다.
  - **Guard**: 요청한 리소스가 현재 사용자 소유인지 검증
  - **Service**: 비즈니스 로직과 트랜잭션
  - **Repository**: Drizzle ORM 쿼리
- 요청 · 응답 스키마를 `src/shared/schemas`에 Zod로 정의해 클라이언트와 서버가 같은 타입과 검증 규칙을 사용합니다.
- 에러는 전역 예외 핸들러로 일관된 응답 형식을 유지합니다.

<br />

## 로컬에서 실행하기

### 요구 사항

- Node.js 20 이상
- pnpm
- Docker (로컬 PostgreSQL용)

### 1. 설치

```bash
git clone https://github.com/diuyuy/study-desk.git
cd study-desk
pnpm install
```

### 2. 환경 변수

루트에 `.env` 파일을 만들고 아래 값을 채웁니다.

```bash
BETTER_AUTH_SECRET=         # 임의의 긴 문자열
BETTER_AUTH_URL=            # 예: http://localhost:3000

POSTGRES_USER=
POSTGRES_PASSWORD=
POSTGRES_DB=
DATABASE_URL=               # 예: postgresql://USER:PASSWORD@localhost:5435/DB

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=
```

### 3. 데이터베이스 실행 및 마이그레이션

```bash
docker compose up -d
pnpm db:mig
```

### 4. 개발 서버 실행

```bash
pnpm dev
```

[http://localhost:3000](http://localhost:3000)에서 확인할 수 있습니다.

### 스크립트

| 명령어                      | 설명                           |
| --------------------------- | ------------------------------ |
| `pnpm dev`                  | 개발 서버 실행                 |
| `pnpm build` / `pnpm start` | 프로덕션 빌드 / 실행           |
| `pnpm lint`                 | ESLint 검사                    |
| `pnpm type`                 | 타입 검사                      |
| `pnpm db:gen`               | Drizzle 마이그레이션 파일 생성 |
| `pnpm db:mig`               | 마이그레이션 적용              |
| `pnpm db:studio`            | Drizzle Studio 실행            |
