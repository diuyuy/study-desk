import type { NoteSummaryDto } from "@/shared/schemas/notes";
import { displayTitle, titleCollator } from "./note-tree";

export type NoteSearchResult = {
  note: NoteSummaryDto;
  /** 화면에 보여 줄 제목 (NFC 로 정규화) */
  title: string;
  /** 노트가 든 폴더의 이름 경로. 루트면 빈 배열 */
  path: string[];
  /** 제목에서 검색어가 처음 나타나는 위치. 강조할 수 없으면 -1 */
  matchStart: number;
  matchLength: number;
};

/** macOS 에서 붙여 넣은 자모 분리 한글도 찾을 수 있게 NFC 로 맞추고, 대소문자를 무시한다. */
const normalize = (value: string) => value.normalize("NFC").toLocaleLowerCase();

/**
 * 제목에 검색어가 들어 있는 노트를 찾는다.
 * 제목이 검색어로 시작하는 노트를 먼저, 나머지는 제목 순으로 정렬한다.
 */
export function searchNotes(
  notes: Readonly<Record<string, NoteSummaryDto>>,
  folderPathById: ReadonlyMap<string, string[]>,
  query: string,
): NoteSearchResult[] {
  const needle = normalize(query.trim());
  if (!needle) return [];

  const results: NoteSearchResult[] = [];

  for (const note of Object.values(notes)) {
    const title = displayTitle(note).normalize("NFC");
    const haystack = normalize(title);
    const index = haystack.indexOf(needle);

    if (index === -1) continue;
    // 소문자로 바꾸며 길이가 달라지는 드문 문자가 있으면 위치가 어긋나므로 강조하지 않는다.
    const aligned = haystack.length === title.length;
    results.push({
      note,
      title,
      path: note.folderId ? (folderPathById.get(note.folderId) ?? []) : [],
      matchStart: aligned ? index : -1,
      matchLength: needle.length,
    });
  }

  return results.sort(
    (a, b) =>
      Number(b.matchStart === 0) - Number(a.matchStart === 0) ||
      titleCollator.compare(a.title, b.title) ||
      a.note.id.localeCompare(b.note.id),
  );
}
