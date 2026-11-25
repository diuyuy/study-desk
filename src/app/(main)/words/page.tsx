import { Suspense } from "react";
import { WordsSkeleton } from "./_components/words-skeleton";
import { WordsView } from "./_components/words-view";

export default function WordsPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-10">
      {/* WordsView 는 useSearchParams 를 읽으므로 Suspense 로 감싼다 */}
      <Suspense fallback={<WordsSkeleton />}>
        <WordsView />
      </Suspense>
    </div>
  );
}
