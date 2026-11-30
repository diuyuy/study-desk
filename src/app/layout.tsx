import type { Metadata, Viewport } from "next";
import { Hahmlet, IBM_Plex_Sans_KR, JetBrains_Mono } from "next/font/google";
import { QueryProvider } from "@/components/query-provider";
import { Toaster } from "@/components/ui";
import { explorerWidthInitScript } from "@/lib/note-explorer-state";
import { sidebarInitScript } from "@/lib/sidebar-state";
import { themeInitScript } from "@/lib/theme-state";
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
  icons: {
    icon: { url: "/favicon.png", sizes: "48x48", type: "image/png" },
    apple: { url: "/pwa-icon-192.png", sizes: "192x192", type: "image/png" },
  },
};

/** 상태바/타이틀바 색: OS 테마에 맞춰 globals.css 의 --background 와 맞춘다 */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f5f8" },
    { media: "(prefers-color-scheme: dark)", color: "#141a2e" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${hahmlet.variable} ${plexSansKr.variable} ${jetbrainsMono.variable} h-full antialiased`}
      // 인라인 스크립트가 하이드레이션 전에 data-sidebar / data-theme / style(--explorer-width) 을 붙이므로 속성 불일치 경고를 끈다
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: sidebarInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: explorerWidthInitScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <QueryProvider>{children}</QueryProvider>
        <Toaster />
      </body>
    </html>
  );
}
