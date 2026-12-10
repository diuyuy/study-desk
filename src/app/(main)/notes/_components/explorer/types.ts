import type { MouseEvent } from "react";
import type { NoteSummaryDto } from "@/shared/schemas/notes";
import type { DragData } from "../../_lib/drag-drop";
import type { EntryKey } from "../../_lib/entry-selection";

export type DeleteTarget =
  | { kind: "folder"; folderPath: string[] }
  | { kind: "note"; noteId: string }
  /** 다중 선택. 다른 선택 폴더 안에 든 항목을 뺀 "가장 위" 항목만 담는다. */
  | {
      kind: "selection";
      noteIds: string[];
      folderIds: string[];
      folderPaths: string[][];
    };

export type NoteSelection = { noteId: string; path: string[] };

/** NoteExplorer 바깥(notes-view)에서 받아 트리에 그대로 전하는 데이터와 동작 */
export type NoteTreeBaseProps = {
  expansion: ReadonlyMap<string, boolean>;
  onToggle: (key: string, open: boolean) => void;
  notes: Readonly<Record<string, NoteSummaryDto>>;
  selectedId: string;
  onSelect: (selection: NoteSelection, button: HTMLButtonElement) => void;
  /** `target` 폴더(빈 배열이면 루트)에 새 노트를 만든다. */
  onCreateNote: (target: string[]) => void;
  /** `target` 폴더(빈 배열이면 루트)에 새 폴더를 만든다. */
  onCreateFolder: (target: string[]) => void;
  onRenameFolder: (folderPath: string[], name: string) => void;
  /** 이 경로 키의 폴더가 나타나면 바로 이름 변경 입력창을 띄운다. (새로 만든 폴더) */
  renameRequest: string | null;
  onRenameRequestHandled: () => void;
  onRenameNote: (noteId: string, title: string) => void;
  /** 노트를 복습 바구니에 담거나 뺀다. */
  onToggleBasket: (noteId: string, inBasket: boolean) => void;
};

/** NoteExplorer 가 직접 만들어 트리에 전하는 다중 선택·삭제 상태 */
export type NoteTreeExplorerState = {
  /** 다중 선택에 들어 있는 항목인지 */
  isEntrySelected: (key: EntryKey) => boolean;
  /** 항목 클릭을 다중 선택에 먼저 넘긴다. ⌘/Ctrl·Shift 클릭이라 선택으로 처리했으면 true. */
  onEntryClick: (event: MouseEvent, key: EntryKey) => boolean;
  /** 다중 선택된 항목 수 */
  selectionCount: number;
  /** 다중 선택 전체의 삭제 확인 창을 띄운다. */
  onRequestSelectionDelete: (button: HTMLButtonElement | null) => void;
  /** 2개 이상 선택했을 때, 선택된 항목을 끌면 대신 실을 선택 전체의 드래그 정보 */
  selectionDrag: (DragData & { kind: "selection" }) | null;
  /** 선택 전체를 끌고 있는 중. 원래 자리의 선택 항목을 흐리게 보여 준다. */
  selectionDragging: boolean;
  /** 삭제 확인 창을 띄운다. button 은 취소했을 때 포커스를 되돌릴 항목 버튼이다. */
  onRequestDelete: (
    target: DeleteTarget,
    button: HTMLButtonElement | null,
  ) => void;
};

/** 트리의 모든 항목이 NoteTreeContext 로 받는 값 */
export type NoteTreeContextValue = NoteTreeBaseProps & NoteTreeExplorerState;
