/** 사이드바 접힘 상태를 저장하는 localStorage 키 */
export const SIDEBAR_STORAGE_KEY = "study-desk:sidebar-collapsed";

/** 접혔을 때 <html data-sidebar="..."> 에 들어가는 값 (globals.css 의 sidebar-collapsed variant 와 일치) */
export const SIDEBAR_COLLAPSED_VALUE = "collapsed";

/**
 * 첫 페인트 전에 저장된 접힘 상태를 <html data-sidebar> 에 반영하는 인라인 스크립트.
 * 하이드레이션 이후에 적용하면 "펼쳐졌다가 접히는" 깜빡임이 생기므로 root layout 의 <head> 에서 실행한다.
 */
export const sidebarInitScript = `try{if(localStorage.getItem(${JSON.stringify(
  SIDEBAR_STORAGE_KEY,
)})==="1")document.documentElement.dataset.sidebar=${JSON.stringify(
  SIDEBAR_COLLAPSED_VALUE,
)}}catch(e){}`;
