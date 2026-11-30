import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Study Desk",
    short_name: "Study Desk",
    description: "단어 복습, 노트, 할 일을 한 책상에서",
    lang: "ko",
    start_url: "/notes",
    scope: "/",
    display: "standalone",
    background_color: "#141a2e",
    theme_color: "#141a2e",
    icons: [
      { src: "/pwa-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
