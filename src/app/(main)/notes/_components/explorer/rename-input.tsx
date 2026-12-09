import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

/**
 * 이름을 그 자리에서 고치는 입력창. Enter 로 확정, Esc 로 취소, 포커스를 잃으면 확정한다.
 * 비워 두거나 바꾸지 않았거나 validate 가 오류를 돌려주면 확정하지 않는다.
 */
export function RenameInput({
  leading,
  label,
  initialValue,
  validate,
  onSubmit,
  onCancel,
}: {
  /** 입력창 앞에 둘 아이콘. 원래 항목과 줄을 맞춘다. */
  leading: ReactNode;
  label: string;
  initialValue: string;
  validate?: (value: string) => string | null;
  onSubmit: (value: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const trimmed = value.trim();
  const changed = trimmed !== initialValue.trim();
  const error = changed && trimmed ? (validate?.(trimmed) ?? null) : null;

  // 메뉴가 닫히면서 포커스가 정리된 뒤에 입력창으로 옮긴다.
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  function commit() {
    if (!trimmed || !changed || error) onCancel();
    else onSubmit(trimmed);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (!error) commit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
    }
  }

  return (
    <div className="px-2 py-1">
      <div className="flex items-center gap-2">
        {leading}
        <input
          ref={inputRef}
          value={value}
          aria-label={label}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commit}
          className={`min-w-0 flex-1 rounded-control border bg-surface px-1.5 py-1 text-small outline-none focus-visible:ring-3 ${error ? "border-danger focus-visible:ring-danger-wash" : "border-interactive focus-visible:ring-interactive-wash"}`}
        />
      </div>
      {error && (
        <p id={errorId} className="mt-1 text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
