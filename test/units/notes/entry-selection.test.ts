import {
  type EntryKey,
  folderKey,
  noteKey,
  rangeBetween,
  topLevelSelection,
  visibleOrder,
} from "@/app/(main)/notes/_lib/entry-selection";
import type { FolderEntry, NoteEntry } from "@/app/(main)/notes/_lib/note-tree";
import type { NoteSummaryDto } from "@/shared/schemas/notes";
import { describe, expect, it } from "vitest";

const TIMESTAMP = "2026-01-01T00:00:00.000Z";

const noteDto = (id: string, title: string): NoteSummaryDto => ({
  id,
  title,
  folderId: null,
  inBasket: false,
  createdAt: TIMESTAMP,
  updatedAt: TIMESTAMP,
  lastReviewedAt: null,
});

const notesById = (...notes: NoteSummaryDto[]) =>
  Object.fromEntries(notes.map((note) => [note.id, note]));

const folder = (
  id: string,
  name: string,
  children: NoteEntry[] = [],
): FolderEntry => ({ folder: name, id, children });

const note = (noteId: string): NoteEntry => ({ noteId });

/** 펼친 폴더 경로 목록으로 펼침 상태를 만든다. */
const expanded = (...paths: string[][]) =>
  new Map(paths.map((path) => [JSON.stringify(path), true]));

describe("noteKey / folderKey", () => {
  it("종류를 접두사로 붙여 같은 id 의 노트와 폴더를 구분한다", () => {
    expect(noteKey("x")).toBe("note:x");
    expect(folderKey("x")).toBe("folder:x");
    expect(noteKey("x")).not.toBe(folderKey("x"));
  });
});

describe("visibleOrder", () => {
  // 루트
  // ├─ a (f1)
  // │  ├─ b (f2)
  // │  │  └─ n3 "다"
  // │  └─ n2 "나"
  // ├─ n1 "가"
  // └─ n4 "라"
  const tree: NoteEntry[] = [
    note("n4"),
    folder("f1", "a", [note("n2"), folder("f2", "b", [note("n3")])]),
    note("n1"),
  ];
  const notes = notesById(
    noteDto("n1", "가"),
    noteDto("n2", "나"),
    noteDto("n3", "다"),
    noteDto("n4", "라"),
  );

  it("빈 트리면 빈 배열", () => {
    expect(visibleOrder([], {}, new Map())).toEqual([]);
  });

  it("모두 접혀 있으면 최상위 항목만 정렬 순서대로 나열한다", () => {
    expect(visibleOrder(tree, notes, new Map())).toEqual([
      "folder:f1",
      "note:n1",
      "note:n4",
    ]);
  });

  it("펼친 폴더의 하위 항목을 폴더 바로 뒤에 정렬 순서대로 나열한다", () => {
    expect(visibleOrder(tree, notes, expanded(["a"]))).toEqual([
      "folder:f1",
      "folder:f2",
      "note:n2",
      "note:n1",
      "note:n4",
    ]);
  });

  it("모두 펼쳐져 있으면 하위 폴더 안까지 나열한다", () => {
    expect(visibleOrder(tree, notes, expanded(["a"], ["a", "b"]))).toEqual([
      "folder:f1",
      "folder:f2",
      "note:n3",
      "note:n2",
      "note:n1",
      "note:n4",
    ]);
  });

  it("하위 폴더가 펼쳐져 있어도 상위 폴더가 접혀 있으면 보이지 않는다", () => {
    expect(visibleOrder(tree, notes, expanded(["a", "b"]))).toEqual([
      "folder:f1",
      "note:n1",
      "note:n4",
    ]);
  });

  it("펼침 상태가 false 로 기록된 폴더는 접힌 것으로 본다", () => {
    const expansion = new Map([[JSON.stringify(["a"]), false]]);
    expect(visibleOrder(tree, notes, expansion)).toEqual([
      "folder:f1",
      "note:n1",
      "note:n4",
    ]);
  });

  it("펼침 상태는 이름 경로로 찾는다", () => {
    // 이름이 b 인 폴더가 루트에도 있지만 ["b"] 는 루트의 b 만 펼친다.
    const withRootB: NoteEntry[] = [...tree, folder("f3", "b", [note("n5")])];
    const allNotes = { ...notes, ...notesById(noteDto("n5", "마")) };

    expect(visibleOrder(withRootB, allNotes, expanded(["b"]))).toEqual([
      "folder:f1",
      "folder:f3",
      "note:n5",
      "note:n1",
      "note:n4",
    ]);
  });

  it("notes 에 없는 노트는 빠진다", () => {
    expect(
      visibleOrder([note("n1"), note("deleted")], notes, new Map()),
    ).toEqual(["note:n1"]);
  });
});

describe("rangeBetween", () => {
  const order: EntryKey[] = [
    "folder:f1",
    "note:n1",
    "note:n2",
    "folder:f2",
    "note:n3",
  ];

  it("기준점부터 대상까지 양 끝을 포함해 돌려준다", () => {
    expect(rangeBetween(order, "note:n1", "folder:f2")).toEqual([
      "note:n1",
      "note:n2",
      "folder:f2",
    ]);
  });

  it("대상이 기준점보다 앞에 있어도 보이는 순서대로 돌려준다", () => {
    expect(rangeBetween(order, "folder:f2", "note:n1")).toEqual([
      "note:n1",
      "note:n2",
      "folder:f2",
    ]);
  });

  it("기준점과 대상이 같으면 그 항목만 돌려준다", () => {
    expect(rangeBetween(order, "note:n2", "note:n2")).toEqual(["note:n2"]);
  });

  it("기준점이 보이지 않으면 대상만 돌려준다", () => {
    expect(rangeBetween(order, "note:hidden", "note:n2")).toEqual(["note:n2"]);
  });

  it("대상이 보이지 않으면 대상만 돌려준다", () => {
    expect(rangeBetween(order, "note:n1", "note:hidden")).toEqual([
      "note:hidden",
    ]);
  });
});

describe("topLevelSelection", () => {
  // 루트
  // ├─ a (f1)
  // │  ├─ b (f2)
  // │  │  └─ n3
  // │  └─ n2
  // ├─ c (f3)
  // └─ n1
  const tree: NoteEntry[] = [
    folder("f1", "a", [folder("f2", "b", [note("n3")]), note("n2")]),
    folder("f3", "c"),
    note("n1"),
  ];

  it("아무것도 선택하지 않으면 빈 결과", () => {
    expect(topLevelSelection(tree, new Set())).toEqual({
      noteIds: [],
      folderIds: [],
      folderPaths: [],
      noteParentPaths: [],
    });
  });

  it("선택한 노트와 그 노트가 들어 있는 폴더 경로를 모은다", () => {
    const selected = new Set([noteKey("n1"), noteKey("n2"), noteKey("n3")]);

    expect(topLevelSelection(tree, selected)).toEqual({
      noteIds: ["n3", "n2", "n1"],
      folderIds: [],
      folderPaths: [],
      noteParentPaths: [["a", "b"], ["a"], []],
    });
  });

  it("선택한 폴더와 그 폴더의 이름 경로를 모은다", () => {
    const selected = new Set([folderKey("f2"), folderKey("f3")]);

    expect(topLevelSelection(tree, selected)).toEqual({
      noteIds: [],
      folderIds: ["f2", "f3"],
      folderPaths: [["a", "b"], ["c"]],
      noteParentPaths: [],
    });
  });

  it("선택한 폴더 안에 든 선택 항목은 빼고 가장 위 항목만 고른다", () => {
    const selected = new Set([
      folderKey("f1"),
      folderKey("f2"),
      noteKey("n2"),
      noteKey("n3"),
      noteKey("n1"),
    ]);

    expect(topLevelSelection(tree, selected)).toEqual({
      noteIds: ["n1"],
      folderIds: ["f1"],
      folderPaths: [["a"]],
      noteParentPaths: [[]],
    });
  });

  it("선택하지 않은 폴더 안의 선택 항목은 고른다", () => {
    const selected = new Set([folderKey("f2"), noteKey("n2")]);

    expect(topLevelSelection(tree, selected)).toEqual({
      noteIds: ["n2"],
      folderIds: ["f2"],
      folderPaths: [["a", "b"]],
      noteParentPaths: [["a"]],
    });
  });

  it("트리에 없는 키는 무시한다", () => {
    const selected = new Set([noteKey("deleted"), folderKey("gone")]);

    expect(topLevelSelection(tree, selected)).toEqual({
      noteIds: [],
      folderIds: [],
      folderPaths: [],
      noteParentPaths: [],
    });
  });

  it("호출할 때마다 새 결과 객체를 만든다", () => {
    const first = topLevelSelection(tree, new Set([noteKey("n1")]));
    const second = topLevelSelection(tree, new Set([noteKey("n2")]));

    expect(first.noteIds).toEqual(["n1"]);
    expect(second.noteIds).toEqual(["n2"]);
  });
});
