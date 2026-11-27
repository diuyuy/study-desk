import { extendTailwindMerge } from "tailwind-merge";

type ClassValue = string | number | false | null | undefined;

/**
 * globals.css 의 @theme 에 정의한 커스텀 토큰을 tailwind-merge 에 알려준다.
 * 등록하지 않으면 예를 들어 `text-body`(글자 크기)를 텍스트 색상으로 오인해
 * `text-foreground` 와 함께 쓸 때 한쪽이 지워진다.
 * @theme 에 토큰을 추가하면 여기에도 같이 추가해야 한다.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "caption",
        "small",
        "body",
        "lead",
        "h4",
        "h3",
        "h2",
        "h1",
        "display",
      ],
      radius: ["control", "card", "dialog"],
      shadow: ["sheet", "lifted", "floating"],
      font: ["display"],
      leading: ["body", "heading", "display"],
      ease: ["paper"],
    },
  },
});

/** 조건부 className 결합 유틸. 충돌하는 Tailwind 클래스는 뒤에 오는 쪽이 이긴다. */
export function cn(...classes: ClassValue[]): string {
  return twMerge(classes.filter(Boolean).join(" "));
}
