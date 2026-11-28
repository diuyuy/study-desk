import type { NoteEntry, StudyNote } from "../mock-notes";

/** 한글·영문을 사전 순으로, 숫자는 크기 순으로(노트 2 < 노트 10) 비교한다. */
const titleCollator = new Intl.Collator("ko", {
  numeric: true,
  sensitivity: "base",
});

export const displayTitle = (note: StudyNote) => note.title.trim() || "제목 없음";

/**
 * 폴더를 먼저 이름순으로 두고, 그 뒤에 노트를 제목의 문자 순서대로 정렬한다.
 * 제목을 고치면 렌더링할 때 다시 정렬되므로 트리에 순서를 따로 저장하지 않는다.
 */
export function sortEntries(
  items: NoteEntry[],
  notes: Readonly<Record<string, StudyNote>>,
): NoteEntry[] {
  const folders = items
    .filter(
      (item): item is Extract<NoteEntry, { folder: string }> => "folder" in item,
    )
    .sort((a, b) => titleCollator.compare(a.folder, b.folder));
  const noteItems = items
    .filter((item): item is { noteId: string } => "noteId" in item)
    .filter((item) => notes[item.noteId])
    .sort(
      (a, b) =>
        titleCollator.compare(
          displayTitle(notes[a.noteId]),
          displayTitle(notes[b.noteId]),
        ) || a.noteId.localeCompare(b.noteId),
    );
  return [...folders, ...noteItems];
}
