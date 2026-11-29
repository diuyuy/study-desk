"use client";

/**
 * 랜딩이 보이는 동안에만 html/body 바깥 영역(스크롤 끝에서 보이는 배경, 스크롤바)을 라이트로 맞춘다.
 *
 * cacheComponents 환경에서는 다른 페이지로 이동해도 이 페이지가 <Activity> 로 숨겨진 채 DOM 에 남는다.
 * 그래서 전역 CSS(`html:has(.theme-light)` 등)로 처리하면 앱 화면까지 라이트 배경이 새어 나간다.
 * 숨겨질 때 ref cleanup 으로 media="not all" 을 걸어 스타일을 끈다.
 */
export function LightPageChrome() {
  return (
    <style
      ref={(style) => {
        if (style) style.media = "";
        return () => {
          if (style) style.media = "not all";
        };
      }}
    >
      {`html, body { background-color: var(--paper); color-scheme: light; }`}
    </style>
  );
}
