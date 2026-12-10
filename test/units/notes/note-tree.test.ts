import {
  buildNoteTree,
  displayTitle,
  type NoteEntry,
  sortEntries,
  titleCollator,
} from "@/app/(main)/notes/_lib/note-tree";
import type { FolderDto } from "@/shared/schemas/folders/common.schema";
import type { NoteSummaryDto } from "@/shared/schemas/notes";
import { describe, expect, it } from "vitest";

const TIMESTAMP = "2026-01-01T00:00:00.000Z";

const folderDto = (
  id: string,
  name: string,
  parentFolderId: string | null = null,
): FolderDto => ({
  id,
  name,
  parentFolderId,
  createdAt: TIMESTAMP,
  updatedAt: TIMESTAMP,
});

const noteDto = (
  id: string,
  title: string,
  folderId: string | null = null,
): NoteSummaryDto => ({
  id,
  title,
  folderId,
  inBasket: false,
  createdAt: TIMESTAMP,
  updatedAt: TIMESTAMP,
  lastReviewedAt: null,
});

const notesById = (...notes: NoteSummaryDto[]) =>
  Object.fromEntries(notes.map((note) => [note.id, note]));

/** 정렬 결과를 비교하기 쉽게 폴더는 이름, 노트는 id 로 바꾼다. */
const labels = (items: NoteEntry[]) =>
  items.map((item) =>
    "folder" in item ? `folder:${item.folder}` : `note:${item.noteId}`,
  );

describe("displayTitle", () => {
  it("제목의 앞뒤 공백을 지운다", () => {
    expect(displayTitle({ title: "  노트  " })).toBe("노트");
  });

  it.each(["", "   ", "\n\t"])(
    "제목이 비어 있으면(%j) '제목 없음'",
    (title) => {
      expect(displayTitle({ title })).toBe("제목 없음");
    },
  );
});

describe("titleCollator", () => {
  it("숫자를 크기 순으로 비교한다", () => {
    expect(titleCollator.compare("노트 2", "노트 10")).toBeLessThan(0);
  });

  it("대소문자를 구분하지 않는다", () => {
    expect(titleCollator.compare("apple", "APPLE")).toBe(0);
  });

  it("한글을 가나다 순으로 비교한다", () => {
    expect(titleCollator.compare("가방", "나무")).toBeLessThan(0);
    expect(titleCollator.compare("하늘", "다리")).toBeGreaterThan(0);
  });
});

describe("buildNoteTree", () => {
  it("빈 목록이면 빈 트리를 만든다", () => {
    const tree = buildNoteTree({ folders: [], notes: [] });

    expect(tree.entries).toEqual([]);
    expect(tree.notes).toEqual({});
    expect(tree.folderIdByKey.size).toBe(0);
    expect(tree.folderPathById.size).toBe(0);
  });

  it("폴더와 노트를 부모 아래에 중첩한다", () => {
    const tree = buildNoteTree({
      folders: [folderDto("f1", "a"), folderDto("f2", "b", "f1")],
      notes: [
        noteDto("n1", "루트 노트"),
        noteDto("n2", "a 노트", "f1"),
        noteDto("n3", "b 노트", "f2"),
      ],
    });

    expect(tree.entries).toEqual([
      {
        folder: "a",
        id: "f1",
        children: [
          { folder: "b", id: "f2", children: [{ noteId: "n3" }] },
          { noteId: "n2" },
        ],
      },
      { noteId: "n1" },
    ]);
  });

  it("자식 폴더가 부모보다 먼저 와도 올바르게 중첩한다", () => {
    const tree = buildNoteTree({
      folders: [
        folderDto("f3", "c", "f2"),
        folderDto("f2", "b", "f1"),
        folderDto("f1", "a"),
      ],
      notes: [],
    });

    expect(tree.entries).toEqual([
      {
        folder: "a",
        id: "f1",
        children: [
          {
            folder: "b",
            id: "f2",
            children: [{ folder: "c", id: "f3", children: [] }],
          },
        ],
      },
    ]);
    expect(tree.folderPathById.get("f3")).toEqual(["a", "b", "c"]);
  });

  it("부모 폴더를 찾지 못한 폴더와 노트는 루트에 둔다", () => {
    const tree = buildNoteTree({
      folders: [folderDto("f1", "고아 폴더", "missing")],
      notes: [noteDto("n1", "고아 노트", "missing")],
    });

    expect(tree.entries).toEqual([
      { folder: "고아 폴더", id: "f1", children: [] },
      { noteId: "n1" },
    ]);
    expect(tree.folderPathById.get("f1")).toEqual(["고아 폴더"]);
  });

  it("트리 안의 순서는 정렬하지 않고 받은 순서를 따른다", () => {
    const tree = buildNoteTree({
      folders: [folderDto("f2", "z"), folderDto("f1", "a")],
      notes: [noteDto("n2", "나"), noteDto("n1", "가")],
    });

    expect(labels(tree.entries)).toEqual([
      "folder:z",
      "folder:a",
      "note:n2",
      "note:n1",
    ]);
  });

  it("노트를 id 로 찾을 수 있게 모은다", () => {
    const n1 = noteDto("n1", "하나");
    const n2 = noteDto("n2", "둘", "f1");
    const tree = buildNoteTree({
      folders: [folderDto("f1", "a")],
      notes: [n1, n2],
    });

    expect(tree.notes).toEqual({ n1, n2 });
  });

  it("폴더 경로와 id 를 서로 찾을 수 있게 모은다", () => {
    const tree = buildNoteTree({
      folders: [
        folderDto("f1", "a"),
        folderDto("f2", "b", "f1"),
        folderDto("f3", "b"),
      ],
      notes: [],
    });

    expect(tree.folderIdByKey).toEqual(
      new Map([
        [JSON.stringify(["a"]), "f1"],
        [JSON.stringify(["a", "b"]), "f2"],
        [JSON.stringify(["b"]), "f3"],
      ]),
    );
    expect(tree.folderPathById).toEqual(
      new Map([
        ["f1", ["a"]],
        ["f2", ["a", "b"]],
        ["f3", ["b"]],
      ]),
    );
  });
});

describe("sortEntries", () => {
  it("폴더를 먼저, 그 뒤에 노트를 둔다", () => {
    const notes = notesById(noteDto("n1", "가"));
    const items: NoteEntry[] = [
      { noteId: "n1" },
      { folder: "하", id: "f1", children: [] },
    ];

    expect(labels(sortEntries(items, notes))).toEqual(["folder:하", "note:n1"]);
  });

  it("폴더를 이름 순으로, 숫자는 크기 순으로 정렬한다", () => {
    const items: NoteEntry[] = [
      { folder: "폴더 10", id: "f1", children: [] },
      { folder: "나", id: "f2", children: [] },
      { folder: "폴더 2", id: "f3", children: [] },
      { folder: "가", id: "f4", children: [] },
    ];

    expect(labels(sortEntries(items, {}))).toEqual([
      "folder:가",
      "folder:나",
      "folder:폴더 2",
      "folder:폴더 10",
    ]);
  });

  it("노트를 제목 순으로, 숫자는 크기 순으로 정렬한다", () => {
    const notes = notesById(
      noteDto("n1", "노트 10"),
      noteDto("n2", "노트 2"),
      noteDto("n3", "가나다"),
    );
    const items: NoteEntry[] = [
      { noteId: "n1" },
      { noteId: "n2" },
      { noteId: "n3" },
    ];

    expect(labels(sortEntries(items, notes))).toEqual([
      "note:n3",
      "note:n2",
      "note:n1",
    ]);
  });

  it("제목 앞뒤 공백은 무시하고, 빈 제목은 '제목 없음'으로 정렬한다", () => {
    const notes = notesById(
      noteDto("n1", "   "),
      noteDto("n2", "  자두"),
      noteDto("n3", "차"),
    );
    const items: NoteEntry[] = [
      { noteId: "n3" },
      { noteId: "n1" },
      { noteId: "n2" },
    ];

    // 자두 < 제목 없음 < 차
    expect(labels(sortEntries(items, notes))).toEqual([
      "note:n2",
      "note:n1",
      "note:n3",
    ]);
  });

  it("제목이 같으면 노트 id 순으로 정렬한다", () => {
    const notes = notesById(
      noteDto("n2", "같은 제목"),
      noteDto("n1", "같은 제목"),
      noteDto("n3", "같은 제목"),
    );
    const items: NoteEntry[] = [
      { noteId: "n3" },
      { noteId: "n1" },
      { noteId: "n2" },
    ];

    expect(labels(sortEntries(items, notes))).toEqual([
      "note:n1",
      "note:n2",
      "note:n3",
    ]);
  });

  it("notes 에 없는 노트는 결과에서 뺀다", () => {
    const notes = notesById(noteDto("n1", "남는 노트"));
    const items: NoteEntry[] = [{ noteId: "n1" }, { noteId: "deleted" }];

    expect(labels(sortEntries(items, notes))).toEqual(["note:n1"]);
  });

  it("하위 항목은 정렬하지 않는다", () => {
    const notes = notesById(noteDto("n1", "나"), noteDto("n2", "가"));
    const inner: NoteEntry[] = [{ noteId: "n1" }, { noteId: "n2" }];
    const [folder] = sortEntries(
      [{ folder: "a", id: "f1", children: inner }],
      notes,
    );

    expect("folder" in folder && labels(folder.children)).toEqual([
      "note:n1",
      "note:n2",
    ]);
  });

  it("넘겨받은 배열을 바꾸지 않는다", () => {
    const notes = notesById(noteDto("n1", "나"), noteDto("n2", "가"));
    const items: NoteEntry[] = [
      { noteId: "n1" },
      { noteId: "n2" },
      { folder: "a", id: "f1", children: [] },
    ];
    const before = [...items];

    sortEntries(items, notes);

    expect(items).toEqual(before);
  });
});
