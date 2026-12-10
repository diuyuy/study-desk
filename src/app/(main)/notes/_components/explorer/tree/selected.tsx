/** 다중 선택된 항목. 열린 노트(bg-interactive-wash)와 구분되도록 테두리를 더한다. */
export const SELECTED =
  "bg-interactive-wash ring-1 ring-inset ring-interactive";

/** 화면에는 색으로만 드러나는 선택 상태를 스크린리더에 알린다. */
export const SelectedLabel = () => <span className="sr-only">(선택됨)</span>;
