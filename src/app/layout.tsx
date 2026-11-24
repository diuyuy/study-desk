import type { Metadata } from "next";
import { Hahmlet, IBM_Plex_Sans_KR, JetBrains_Mono } from "next/font/google";
import { Toaster } from "@/components/ui";
import "./globals.css";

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

export const metadata: Metadata = {
  title: "Study Desk",
  description: "단어 복습, 노트, 할 일을 한 책상에서",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${hahmlet.variable} ${plexSansKr.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
