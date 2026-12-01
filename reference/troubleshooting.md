# Troubleshooting

## 로그아웃 → 재로그인 후 UserMenu 가 비활성화되는 문제 (cacheComponents + Activity)

- 환경: Next.js 16.4.6, `cacheComponents: true`
- 관련 파일
  - `src/app/(main)/_components/user-menu.tsx`
  - `src/app/(auth)/sign-in/_components/sign-in-form.tsx`
  - `src/app/(auth)/sign-up/_components/sign-up-form.tsx`
- 참고 문서: `node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`

### 증상

로그아웃한 뒤 다시 로그인해 `/notes` 로 이동하면 사이드바/헤더의 UserMenu 트리거가 비활성화(`opacity-45`, 클릭 불가) 상태로 보인다.
새로고침하거나 다른 라우트를 여러 번 거친 뒤에는 정상으로 보여서 "가끔" 생기는 것처럼 느껴진다.

> **주의:** 처음 접속해서 로그인했을 때(로그아웃을 거치지 않은 것으로 보이는 경우)도 트리거가 `disabled` 상태(아바타·이름·이메일이 흐리게 보임)로 계속 유지되는 현상이 관찰됐다.
> 아래 원인은 "로그아웃 → 재로그인" 흐름만 설명한다. 트리거가 `disabled` 가 되려면 `pending === true` 여야 하고, 이 값을 `true` 로 만드는 곳은 `signOut` 뿐이라 로그아웃 이력이 없는 탭에서는 코드상 재현 경로를 찾지 못했다.
> 같은 탭에서 이전에 클라이언트 이동으로 로그아웃한 적이 있었을 가능성이 높지만 확인하지 못했다. 최종 해결(전체 페이지 로드) 적용 후에는 이 경우도 재현되지 않는다.

### 원인

`cacheComponents` 를 켜면 Next.js 는 클라이언트 이동 시 이전 라우트를 **언마운트하지 않고 React `<Activity mode="hidden">` 으로 숨긴다** (`display: none`). React state 와 DOM 상태가 그대로 보존되고, 최대 3개 라우트까지 유지된다.

```
로그아웃 클릭
 └ useSignOut: setPending(true) → authClient.signOut() 성공
 └ router.replace("/sign-in")      ← 이동할 것이므로 pending 을 되돌리지 않음
     └ (main) 트리는 언마운트되지 않고 Activity 로 숨겨짐 → pending === true 보존

로그인 성공
 └ router.replace("/notes") + router.refresh()
     └ 보존돼 있던 (main) 트리가 다시 보임 → pending === true 복원
     └ <DropdownMenuTrigger disabled={pending}> → 비활성화
```

- `router.refresh()` 는 서버 컴포넌트 데이터만 다시 가져오고 클라이언트 `useState` 는 초기화하지 않는다. 그래서 사용자 이름/이메일(서버 렌더)은 갱신되지만 `pending` 은 그대로 남는다.
- 보존 라우트가 3개를 넘어 (main) 트리가 밀려나거나 전체 페이지 로드로 들어오면 새로 렌더되므로 재현되지 않는다.
- 같은 이유로 로그인·회원가입 폼의 pending / 에러 메시지 / 입력값(비밀번호 포함)도 보존될 수 있다.

### 시도 1: `useLayoutEffect` cleanup 으로 상태 초기화 (폐기)

문서의 권장 패턴대로, Activity 가 숨길 때 실행되는 layout effect cleanup 에서 일시적인 상태를 초기화했다.

```tsx
// user-menu.tsx (useSignOut)
useLayoutEffect(() => {
  return () => setPending(false);
}, []);

// sign-in-form.tsx / sign-up-form.tsx
useLayoutEffect(() => {
  const form = formRef.current;
  return () => {
    setFieldErrors({});
    setFormError(null);
    setEmailPending(false);
    setGooglePending(false);
    form?.reset();
  };
}, []);
```

**결과:** 로그인 후 `/notes` 로 넘어가지 않고 로그인 버튼이 계속 pending 상태로 멈추는 새 문제가 생겼다.

- cleanup 은 화면 전환이 커밋된 **뒤** 실행되므로, 실행됐다면 pending 은 `false` 가 되어야 한다. pending 이 남아 있었다는 것은 전환 자체가 끝나지 않았다는 뜻이다.
- 이 코드가 직접 전환을 막은 것인지, `router.replace` 직후 `router.refresh()` 호출이나 보존된 이전 라우트와의 상호작용 때문인지는 재현해서 확인하지 못했다 (**근본 원인 미확정**).

### 최종 해결: 사용자가 바뀌는 이동은 전체 페이지 로드로

문서의 "State and authentication" 절은 로그아웃 같은 흐름에서 `router.push` 대신 `window.location` 으로 전체 페이지를 다시 불러와 클라이언트 상태를 모두 비우라고 권장한다. 이 방식이면 Activity 보존이 끼어들 여지가 없어서 두 문제가 함께 사라진다.

시도 1 의 `useLayoutEffect` 코드는 모두 제거하고 아래처럼 바꿨다.

```tsx
// user-menu.tsx — 로그아웃
queryClient.clear();
window.location.replace("/sign-in"); // 기존: router.replace("/sign-in")

// sign-in-form.tsx / sign-up-form.tsx — 로그인·가입 성공
window.location.replace(AFTER_AUTH_PATH); // 기존: router.replace(AFTER_AUTH_PATH) + router.refresh()
```

- 페이지가 바뀔 때까지 pending 상태가 유지되므로 중복 제출 방지는 그대로다.
- Google 로그인(`google-auth-button.tsx`)은 원래 Google 동의 화면을 거쳐 전체 페이지 로드로 돌아오므로 변경하지 않았다.
- 트레이드오프: 로그인/로그아웃 때마다 전체 페이지를 한 번 새로 불러온다.

### 남은 확인 사항

- [x] 로그인 → `/notes` 흐름 브라우저에서 확인 (최종 해결 적용 후 UserMenu 비활성화 · 로그인 pending 멈춤 모두 재현되지 않음)
- [ ] 처음 접속 후 로그인했을 때 `disabled` 가 된 경로 (로그아웃 이력 없이 `pending === true` 가 되는 경로를 코드상 찾지 못함)
- [ ] 시도 1 에서 화면 전환이 멈춘 근본 원인 (재현 필요)
- [ ] Google 동의 화면에서 브라우저 뒤로가기 시, 브라우저 bfcache 로 복원된 Google 버튼이 로딩 상태로 남을 수 있음 (필요하면 `pageshow` 이벤트로 처리)

### 교훈

- `cacheComponents` 환경에서는 "이동하면 언마운트된다"는 가정이 깨진다. 이동 직전에 바꾸고 되돌리지 않는 상태(pending, 열림 여부, 메시지 등)는 다시 돌아왔을 때 그대로 복원된다.
- 사용자(세션)가 바뀌는 이동은 클라이언트 이동보다 전체 페이지 로드가 안전하다.
- 일시적인 UI 상태를 초기화해야 하면 `useLayoutEffect` cleanup 이나 `useRouter().bfcacheId` 를 key 로 쓰는 방법이 있다 (문서 참고).
