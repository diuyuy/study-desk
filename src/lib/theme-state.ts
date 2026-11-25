/** 사용자가 고른 테마를 저장하는 localStorage 키 */
export const THEME_STORAGE_KEY = "study-desk:theme";

export type Theme = "system" | "light" | "dark";

/**
 * 첫 페인트 전에 저장된 테마를 <html data-theme> 에 반영하는 인라인 스크립트.
 * "system" 이면 속성을 붙이지 않아 globals.css 의 prefers-color-scheme 을 따른다.
 */
export const themeInitScript = `try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
