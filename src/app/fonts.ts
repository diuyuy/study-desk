import { Hahmlet, IBM_Plex_Sans_KR, JetBrains_Mono } from "next/font/google";

/** 제목, 플래시카드 단어 등 표시용 서체 (가변 굵기) */
const hahmlet = Hahmlet({
  variable: "--font-hahmlet",
  subsets: ["latin"],
  display: "swap",
});

/** 본문, UI 서체 */
const plexSansKr = IBM_Plex_Sans_KR({
  variable: "--font-plex-kr",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

/** 노트의 코드 블록 전용 */
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

/**
 * <html> 에 붙이는 서체 CSS 변수 클래스.
 * 루트 layout 과 global-error(루트 layout 을 대체) 가 함께 쓴다.
 */
export const fontVariables = `${hahmlet.variable} ${plexSansKr.variable} ${jetbrainsMono.variable}`;
