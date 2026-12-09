import type { ReactNode } from "react";

/** 상세 영역의 로딩·에러·안내 화면 틀. 좁은 화면에서는 노트를 읽는 중일 때만 보인다. */
export function DetailPlaceholder({
  reading,
  children,
}: {
  reading: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={`h-full min-w-0 flex-1 overflow-y-auto bg-surface md:block ${reading ? "block" : "hidden"}`}
    >
      <div className="mx-auto max-w-3xl px-5 py-5 md:px-8 md:py-8 lg:px-12">
        {children}
      </div>
    </section>
  );
}
