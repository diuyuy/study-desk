import { searchNotes } from "@/app/(main)/notes/_lib/note-search";
import type { NoteSummaryDto } from "@/shared/schemas/notes";
import { describe, expect, it } from "vitest";

const TIMESTAMP = "2026-01-01T00:00:00.000Z";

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

const search = (
  notes: NoteSummaryDto[],
  query: string,
  folderPathById: ReadonlyMap<string, string[]> = new Map(),
) => searchNotes(notesById(...notes), folderPathById, query);

const ids = (results: ReturnType<typeof searchNotes>) =>
  results.map((result) => result.note.id);

describe("searchNotes", () => {
  it.each(["", "   ", "\n\t"])("검색어가 비어 있으면(%j) 빈 배열", (query) => {
    expect(search([noteDto("n1", "노트")], query)).toEqual([]);
  });

  it("제목에 검색어가 들어 있는 노트만 찾는다", () => {
    const notes = [
      noteDto("n1", "자료구조 정리"),
      noteDto("n2", "알고리즘"),
      noteDto("n3", "운영체제 정리"),
    ];

    expect(ids(search(notes, "정리"))).toEqual(["n3", "n1"]);
  });

  it("검색어 앞뒤 공백은 무시한다", () => {
    expect(ids(search([noteDto("n1", "리액트 훅")], "  훅  "))).toEqual(["n1"]);
  });

  it("대소문자를 구분하지 않는다", () => {
    const [result] = search([noteDto("n1", "React Hooks")], "HOOK");

    expect(result).toMatchObject({
      title: "React Hooks",
      matchStart: 6,
      matchLength: 4,
    });
  });

  it("제목에서 검색어가 처음 나타나는 위치를 강조한다", () => {
    const [result] = search([noteDto("n1", "가나 가나")], "가나");

    expect(result).toMatchObject({ matchStart: 0, matchLength: 2 });
  });

  it("빈 제목은 '제목 없음'으로 찾는다", () => {
    const [result] = search([noteDto("n1", "  ")], "제목");

    expect(result).toMatchObject({ title: "제목 없음", matchStart: 0 });
  });

  describe("유니코드 정규화", () => {
    it("자모가 분리된(NFD) 검색어로도 찾고, 길이는 합친 글자 기준이다", () => {
      const [result] = search(
        [noteDto("n1", "한글 노트")],
        "노트".normalize("NFD"),
      );

      expect(result).toMatchObject({ matchStart: 3, matchLength: 2 });
    });

    it("자모가 분리된(NFD) 제목도 찾고, 보여 줄 제목은 NFC 로 바꾼다", () => {
      const nfdTitle = "한글 노트".normalize("NFD");
      const [result] = search([noteDto("n1", nfdTitle)], "노트");

      expect(result.title).toBe("한글 노트");
      expect(result.title).not.toBe(nfdTitle);
      expect(result).toMatchObject({ matchStart: 3, matchLength: 2 });
    });

    it("소문자로 바꾸면 길이가 달라지는 제목은 찾되 강조하지 않는다", () => {
      // "İ" 는 소문자로 바꾸면 "i̇"(두 글자)가 된다.
      const [result] = search([noteDto("n1", "İstanbul 여행")], "여행");

      expect(result).toMatchObject({ title: "İstanbul 여행", matchStart: -1 });
    });
  });

  describe("폴더 경로", () => {
    const folderPathById = new Map([["f1", ["공부", "CS"]]]);

    it("노트가 든 폴더의 이름 경로를 붙인다", () => {
      const [result] = search(
        [noteDto("n1", "네트워크", "f1")],
        "네트",
        folderPathById,
      );

      expect(result.path).toEqual(["공부", "CS"]);
    });

    it("루트 노트는 빈 경로", () => {
      const [result] = search(
        [noteDto("n1", "네트워크")],
        "네트",
        folderPathById,
      );

      expect(result.path).toEqual([]);
    });

    it("폴더를 찾지 못하면 빈 경로", () => {
      const [result] = search(
        [noteDto("n1", "네트워크", "missing")],
        "네트",
        folderPathById,
      );

      expect(result.path).toEqual([]);
    });
  });

  describe("정렬", () => {
    it("제목이 검색어로 시작하는 노트를 먼저 둔다", () => {
      const notes = [
        noteDto("n1", "가 리액트"),
        noteDto("n2", "리액트 훅"),
        noteDto("n3", "나 리액트"),
        noteDto("n4", "리액트 상태"),
      ];

      expect(ids(search(notes, "리액트"))).toEqual(["n4", "n2", "n1", "n3"]);
    });

    it("같은 그룹 안에서는 제목 순으로, 숫자는 크기 순으로 정렬한다", () => {
      const notes = [
        noteDto("n1", "노트 10"),
        noteDto("n2", "노트 2"),
        noteDto("n3", "노트 1"),
      ];

      expect(ids(search(notes, "노트"))).toEqual(["n3", "n2", "n1"]);
    });

    it("제목이 같으면 노트 id 순으로 정렬한다", () => {
      const notes = [
        noteDto("n3", "같은 제목"),
        noteDto("n1", "같은 제목"),
        noteDto("n2", "같은 제목"),
      ];

      expect(ids(search(notes, "제목"))).toEqual(["n1", "n2", "n3"]);
    });
  });
});
