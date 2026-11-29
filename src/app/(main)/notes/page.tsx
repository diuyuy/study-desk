import { Suspense } from "react";
import { NotesView } from "./_components/notes-view";

export default function NotesPage() {
  // NotesView 는 열린 노트를 `?note=` 쿼리에서 읽는다. (useSearchParams 는 Suspense 경계가 필요하다)
  return (
    <Suspense>
      <NotesView />
    </Suspense>
  );
}
