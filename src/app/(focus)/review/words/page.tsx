import { Suspense } from "react";
import { WordSession } from "./_components/word-session";

export default function WordReviewPage() {
  return (
    <Suspense fallback={<p className="p-5">단어 불러오는 중…</p>}>
      <WordSession />
    </Suspense>
  );
}
