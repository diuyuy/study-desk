/** 노트 탐색기 너비를 저장하는 localStorage 키 */
export const EXPLORER_WIDTH_STORAGE_KEY = "study-desk:note-explorer-width";

/** 탐색기 너비를 담는 CSS 변수. <html> 에 붙고 탐색기 래퍼가 읽는다 */
export const EXPLORER_WIDTH_VAR = "--explorer-width";

export const EXPLORER_WIDTH = {
  min: 224,
  max: 480,
  default: 256,
  /** 키보드 화살표 한 번에 바뀌는 양 */
  step: 16,
} as const;

/**
 * 첫 페인트 전에 저장된 탐색기 너비를 <html style="--explorer-width"> 에 반영하는 인라인 스크립트.
 * 하이드레이션 이후에 적용하면 "기본 너비였다가 넓어지는" 깜빡임이 생기므로 root layout 의 <head> 에서 실행한다.
 */
export const explorerWidthInitScript = `try{var w=Number(localStorage.getItem(${JSON.stringify(
  EXPLORER_WIDTH_STORAGE_KEY,
)}));if(w>0)document.documentElement.style.setProperty(${JSON.stringify(
  EXPLORER_WIDTH_VAR,
)},Math.round(Math.min(Math.max(w,${EXPLORER_WIDTH.min}),${EXPLORER_WIDTH.max}))+"px")}catch(e){}`;
