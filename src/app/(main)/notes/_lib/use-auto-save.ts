import { useCallback, useEffect, useRef, useState } from "react";

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

/**
 * 변경분(patch)을 모아 두었다가 delay 뒤에 한 번에 저장한다.
 * - schedule(patch): 변경분을 합치고 타이머를 다시 건다.
 * - flush(): 대기 중인 변경분을 즉시 저장한다.
 * - 언마운트될 때 대기 중인 변경분을 저장하므로, 노트를 바꿔도 입력이 사라지지 않는다.
 */
export function useAutoSave<T extends object>(
  save: (patch: Partial<T>) => void | Promise<void>,
  delay = 800,
) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const pending = useRef<Partial<T> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saveRef = useRef(save);

  useEffect(() => {
    saveRef.current = save;
  });

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const patch = pending.current;
    if (!patch) return;
    pending.current = null;

    setStatus("saving");
    try {
      await saveRef.current(patch);
      // 저장하는 동안 새 변경분이 들어왔으면 "pending" 을 유지한다.
      setStatus((current) => (pending.current ? current : "saved"));
    } catch {
      setStatus("error");
    }
  }, []);

  const schedule = useCallback(
    (patch: Partial<T>) => {
      pending.current = { ...pending.current, ...patch };
      setStatus("pending");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), delay);
    },
    [delay, flush],
  );

  useEffect(() => () => void flush(), [flush]);

  return { status, schedule, flush };
}
