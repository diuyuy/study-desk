import type {
  GetNoteTreeResponseDto,
  NoteSummaryDto,
} from "@/shared/schemas/notes";

/** 폴더는 이름 경로로 구분한다. (서버가 같은 위치의 폴더 이름 중복을 막는다) */
export type FolderEntry = { folder: string; id: string; children: NoteEntry[] };
export type NoteEntry = { noteId: string } | FolderEntry;

type NoteTreeData = GetNoteTreeResponseDto["data"];

export type NoteTree = {
  entries: NoteEntry[];
  notes: Readonly<Record<string, NoteSummaryDto>>;
  /** 폴더 경로 키(JSON.stringify(path)) → 폴더 id */
  folderIdByKey: ReadonlyMap<string, string>;
  /** 폴더 id → 폴더 이름 경로 */
  folderPathById: ReadonlyMap<string, string[]>;
};

/** 한글·영문을 사전 순으로, 숫자는 크기 순으로(노트 2 < 노트 10) 비교한다. */
export const titleCollator = new Intl.Collator("ko", {
  numeric: true,
  sensitivity: "base",
});

export const displayTitle = (note: Pick<NoteSummaryDto, "title">) =>
  note.title.trim() || "제목 없음";

/**
 * 서버의 평평한 폴더·노트 목록을 탐색기용 중첩 트리로 바꾼다.
 * 부모를 찾지 못한 폴더·노트는 루트에 둔다.
 */
export function buildNoteTree({ folders, notes }: NoteTreeData): NoteTree {
  const root: NoteEntry[] = [];
  const folderEntries = new Map<string, FolderEntry>(
    folders.map((folder) => [
      folder.id,
      { folder: folder.name, id: folder.id, children: [] },
    ]),
  );

  const childrenOf = (folderId: string | null) =>
    (folderId !== null && folderEntries.get(folderId)?.children) || root;

  for (const folder of folders) {
    childrenOf(folder.parentFolderId).push(folderEntries.get(folder.id)!);
  }

  for (const note of notes) {
    childrenOf(note.folderId).push({ noteId: note.id });
  }

  const folderIdByKey = new Map<string, string>();
  const folderPathById = new Map<string, string[]>();
  const visit = (items: NoteEntry[], path: string[]) => {
    for (const entry of items) {
      if (!("folder" in entry)) continue;
      const folderPath = [...path, entry.folder];
      folderIdByKey.set(JSON.stringify(folderPath), entry.id);
      folderPathById.set(entry.id, folderPath);
      visit(entry.children, folderPath);
    }
  };

  visit(root, []);

  return {
    entries: root,
    notes: Object.fromEntries(notes.map((note) => [note.id, note])),
    folderIdByKey,
    folderPathById,
  };
}

/**
 * 폴더를 먼저 이름순으로 두고, 그 뒤에 노트를 제목의 문자 순서대로 정렬한다.
 * 제목을 고치면 렌더링할 때 다시 정렬되므로 트리에 순서를 따로 저장하지 않는다.
 */
export function sortEntries(
  items: NoteEntry[],
  notes: Readonly<Record<string, NoteSummaryDto>>,
): NoteEntry[] {
  const folders = items
    .filter((item): item is FolderEntry => "folder" in item)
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
