export const NOTE_DRAG_TYPE = "note";
export const FOLDER_DRAG_TYPE = "folder";
export const DRAG_TYPES = [NOTE_DRAG_TYPE, FOLDER_DRAG_TYPE];

/** 닫힌 폴더 위에 이 시간(ms) 이상 머무르면 폴더를 펼친다. */
export const AUTO_EXPAND_DELAY = 600;

/**
 * 폴더는 <li> 전체(하위 항목 포함)가 드롭 대상이라 중첩된다.
 * 깊은 폴더일수록 우선순위를 높여 포인터 아래의 가장 안쪽 폴더가 선택되게 하고,
 * 루트(탐색기 전체)는 어떤 폴더보다도 낮게 둔다.
 */
export const ROOT_COLLISION_PRIORITY = 1;
export const folderCollisionPriority = (depth: number) =>
  ROOT_COLLISION_PRIORITY + depth;

export const DROP_HIGHLIGHT = "ring-2 ring-inset ring-interactive";

/** 다중 선택된 항목. 열린 노트(bg-interactive-wash)와 구분되도록 테두리를 더한다. */
export const SELECTED =
  "bg-interactive-wash ring-1 ring-inset ring-interactive";

/** 화면에는 색으로만 드러나는 선택 상태를 스크린리더에 알린다. */
export const SelectedLabel = () => <span className="sr-only">(선택됨)</span>;
