import {
  canAcceptFolderDrop,
  canDrop,
  type DragData,
  dropBlockReason,
  type DropTargetData,
  toMoveRequest,
} from "@/app/(main)/notes/_lib/drag-drop";
import type { TopLevelSelection } from "@/app/(main)/notes/_lib/entry-selection";
import type { FolderEntry, NoteEntry } from "@/app/(main)/notes/_lib/note-tree";
import { describe, expect, it } from "vitest";

const folder = (name: string, children: NoteEntry[] = []): FolderEntry => ({
  folder: name,
  id: `id-${name}`,
  children,
});

const note = (noteId: string): NoteEntry => ({ noteId });

const target = (
  path: string[],
  children: NoteEntry[] = [],
): DropTargetData => ({ path, children });

const noteDrag = (parentPath: string[], noteId = "n1"): DragData => ({
  kind: "note",
  noteId,
  parentPath,
});

const folderDrag = (folderPath: string[]): DragData => ({
  kind: "folder",
  folderPath,
  parentPath: folderPath.slice(0, -1),
});

const selectionDrag = ({
  folderPaths = [],
  noteParentPaths = [],
}: {
  folderPaths?: string[][];
  noteParentPaths?: string[][];
}): DragData => {
  const selection: TopLevelSelection = {
    noteIds: noteParentPaths.map((_, i) => `n${i}`),
    folderIds: folderPaths.map((path) => `id-${path.join("/")}`),
    folderPaths,
    noteParentPaths,
  };
  return {
    kind: "selection",
    selection,
    count: folderPaths.length + noteParentPaths.length,
  };
};

describe("dropBlockReason", () => {
  describe("노트", () => {
    it("이미 들어 있는 폴더에 놓으면 same-place", () => {
      expect(dropBlockReason(noteDrag(["a"]), target(["a"]))).toBe(
        "same-place",
      );
    });

    it("루트에 있는 노트를 루트에 놓으면 same-place", () => {
      expect(dropBlockReason(noteDrag([]), target([]))).toBe("same-place");
    });

    it("다른 폴더로 옮기면 null", () => {
      expect(dropBlockReason(noteDrag([]), target(["a"]))).toBeNull();
      expect(dropBlockReason(noteDrag(["a"]), target([]))).toBeNull();
      expect(dropBlockReason(noteDrag(["a"]), target(["a", "b"]))).toBeNull();
    });

    it("대상 폴더에 같은 id 의 노트가 있어도 막지 않는다", () => {
      expect(
        dropBlockReason(noteDrag([], "n1"), target(["a"], [note("n1")])),
      ).toBeNull();
    });
  });

  describe("폴더", () => {
    it("이미 들어 있는 폴더에 놓으면 same-place", () => {
      expect(
        dropBlockReason(folderDrag(["a", "b"]), target(["a"], [folder("b")])),
      ).toBe("same-place");
    });

    it("자기 자신에 놓으면 into-self", () => {
      expect(dropBlockReason(folderDrag(["a"]), target(["a"]))).toBe(
        "into-self",
      );
    });

    it("하위 폴더에 놓으면 into-self", () => {
      expect(dropBlockReason(folderDrag(["a"]), target(["a", "b", "c"]))).toBe(
        "into-self",
      );
    });

    it("이름이 같은 접두사로 시작할 뿐인 형제 폴더는 into-self 가 아니다", () => {
      expect(dropBlockReason(folderDrag(["a"]), target(["ab"]))).toBeNull();
    });

    it("대상에 같은 이름의 폴더가 있으면 name-conflict", () => {
      expect(
        dropBlockReason(
          folderDrag(["a", "x"]),
          target(["b"], [folder("x"), note("n1")]),
        ),
      ).toBe("name-conflict");
    });

    it("같은 이름의 폴더가 대상의 더 깊은 곳에만 있으면 막지 않는다", () => {
      expect(
        dropBlockReason(
          folderDrag(["a", "x"]),
          target(["b"], [folder("y", [folder("x")])]),
        ),
      ).toBeNull();
    });

    it("다른 폴더로 옮길 수 있으면 null", () => {
      expect(
        dropBlockReason(folderDrag(["a", "x"]), target([], [folder("a")])),
      ).toBeNull();
      expect(
        dropBlockReason(folderDrag(["x"]), target(["a"], [folder("y")])),
      ).toBeNull();
    });
  });

  describe("다중 선택", () => {
    it("선택한 폴더 자신에 놓으면 into-self", () => {
      const data = selectionDrag({
        folderPaths: [["a"]],
        noteParentPaths: [["b"]],
      });
      expect(dropBlockReason(data, target(["a"]))).toBe("into-self");
    });

    it("선택한 폴더 중 하나의 하위 폴더에 놓으면 into-self", () => {
      const data = selectionDrag({ folderPaths: [["a"], ["b"]] });
      expect(dropBlockReason(data, target(["b", "c"]))).toBe("into-self");
    });

    it("into-self 를 name-conflict 보다 먼저 판단한다", () => {
      const data = selectionDrag({ folderPaths: [["a"], ["b", "x"]] });
      expect(dropBlockReason(data, target(["a"], [folder("x")]))).toBe(
        "into-self",
      );
    });

    it("옮길 폴더끼리 이름이 같으면 name-conflict", () => {
      const data = selectionDrag({
        folderPaths: [
          ["a", "x"],
          ["b", "x"],
        ],
      });
      expect(dropBlockReason(data, target(["c"]))).toBe("name-conflict");
    });

    it("대상에 같은 이름의 폴더가 있으면 name-conflict", () => {
      const data = selectionDrag({
        folderPaths: [["a", "x"]],
        noteParentPaths: [["a"]],
      });
      expect(dropBlockReason(data, target(["b"], [folder("x")]))).toBe(
        "name-conflict",
      );
    });

    it("이미 대상에 있는 폴더는 이름 검사에서 제외한다", () => {
      // ["c", "x"] 는 이미 c 안에 있으므로 옮겨지지 않고, ["a", "x"] 와 겹치지 않는다.
      const data = selectionDrag({
        folderPaths: [
          ["c", "x"],
          ["a", "y"],
        ],
      });
      expect(dropBlockReason(data, target(["c"], [folder("x")]))).toBeNull();
    });

    it("이미 대상에 있는 폴더와 같은 이름의 폴더를 옮기면 name-conflict", () => {
      const data = selectionDrag({
        folderPaths: [
          ["c", "x"],
          ["a", "x"],
        ],
      });
      expect(dropBlockReason(data, target(["c"], [folder("x")]))).toBe(
        "name-conflict",
      );
    });

    it("모든 항목이 이미 대상에 있으면 same-place", () => {
      const data = selectionDrag({
        folderPaths: [["c", "x"]],
        noteParentPaths: [["c"], ["c"]],
      });
      expect(dropBlockReason(data, target(["c"], [folder("x")]))).toBe(
        "same-place",
      );
    });

    it("노트 하나라도 다른 곳에서 오면 null", () => {
      const data = selectionDrag({ noteParentPaths: [["c"], ["d"]] });
      expect(dropBlockReason(data, target(["c"]))).toBeNull();
    });

    it("폴더 하나라도 다른 곳에서 오면 null", () => {
      const data = selectionDrag({
        folderPaths: [["a", "x"]],
        noteParentPaths: [["c"]],
      });
      expect(dropBlockReason(data, target(["c"]))).toBeNull();
    });

    it("루트에서 폴더로, 폴더에서 루트로 옮길 수 있다", () => {
      expect(
        dropBlockReason(
          selectionDrag({ folderPaths: [["x"]], noteParentPaths: [[]] }),
          target(["a"]),
        ),
      ).toBeNull();
      expect(
        dropBlockReason(
          selectionDrag({
            folderPaths: [["a", "x"]],
            noteParentPaths: [["a"]],
          }),
          target([], [folder("a")]),
        ),
      ).toBeNull();
    });

    it("빈 선택은 옮길 것이 없으므로 same-place", () => {
      expect(dropBlockReason(selectionDrag({}), target(["a"]))).toBe(
        "same-place",
      );
    });
  });
});

describe("canDrop", () => {
  it("막는 이유가 없으면 true", () => {
    expect(canDrop(noteDrag([]), target(["a"]))).toBe(true);
  });

  it.each([
    ["same-place", noteDrag(["a"]), target(["a"])],
    ["into-self", folderDrag(["a"]), target(["a", "b"])],
    ["name-conflict", folderDrag(["a", "x"]), target([], [folder("x")])],
  ])("%s 이면 false", (_, data, dropTarget) => {
    expect(canDrop(data, dropTarget)).toBe(false);
  });
});

describe("canAcceptFolderDrop", () => {
  it("노트는 어느 폴더든 후보가 된다", () => {
    expect(canAcceptFolderDrop(noteDrag(["a"]), ["a"])).toBe(true);
    expect(canAcceptFolderDrop(noteDrag([]), ["a", "b"])).toBe(true);
  });

  describe("폴더", () => {
    it("자기 자신은 후보에서 빠진다", () => {
      expect(canAcceptFolderDrop(folderDrag(["a", "b"]), ["a", "b"])).toBe(
        false,
      );
    });

    it("하위 폴더는 후보에서 빠진다", () => {
      expect(canAcceptFolderDrop(folderDrag(["a"]), ["a", "b", "c"])).toBe(
        false,
      );
    });

    it("상위·형제 폴더는 후보가 된다", () => {
      expect(canAcceptFolderDrop(folderDrag(["a", "b"]), ["a"])).toBe(true);
      expect(canAcceptFolderDrop(folderDrag(["a", "b"]), ["a", "c"])).toBe(
        true,
      );
    });

    it("이름 문자열이 아니라 경로 단위로 비교한다", () => {
      expect(canAcceptFolderDrop(folderDrag(["a"]), ["ab"])).toBe(true);
    });
  });

  describe("다중 선택", () => {
    it("선택한 폴더 중 하나라도 이 폴더(또는 상위)면 후보에서 빠진다", () => {
      const data = selectionDrag({ folderPaths: [["a"], ["b"]] });
      expect(canAcceptFolderDrop(data, ["b"])).toBe(false);
      expect(canAcceptFolderDrop(data, ["b", "c"])).toBe(false);
    });

    it("선택한 폴더와 관계없는 폴더는 후보가 된다", () => {
      const data = selectionDrag({
        folderPaths: [["a"]],
        noteParentPaths: [["c"]],
      });
      expect(canAcceptFolderDrop(data, ["c"])).toBe(true);
    });

    it("노트만 선택했으면 어느 폴더든 후보가 된다", () => {
      const data = selectionDrag({ noteParentPaths: [["a"]] });
      expect(canAcceptFolderDrop(data, ["a"])).toBe(true);
    });
  });
});

describe("toMoveRequest", () => {
  it("노트 이동 요청을 만든다", () => {
    expect(toMoveRequest(noteDrag(["a"], "n1"), ["b"])).toEqual({
      kind: "note",
      noteId: "n1",
      target: ["b"],
    });
  });

  it("폴더 이동 요청을 만든다", () => {
    expect(toMoveRequest(folderDrag(["a", "x"]), [])).toEqual({
      kind: "folder",
      folderPath: ["a", "x"],
      target: [],
    });
  });

  it("다중 선택 이동 요청을 만든다", () => {
    const data = selectionDrag({
      folderPaths: [["a"]],
      noteParentPaths: [[]],
    });
    if (data.kind !== "selection") throw new Error("unreachable");

    expect(toMoveRequest(data, ["b"])).toEqual({
      kind: "selection",
      selection: data.selection,
      target: ["b"],
    });
  });
});
