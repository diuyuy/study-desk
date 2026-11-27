"use client";

import { cn } from "@/lib/cn";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./button";
import { useToastStore, type ToastData, type ToastTone } from "./toast-store";

/* =========================================================================
   Toaster
   -------------------------------------------------------------------------
   루트 레이아웃에 한 번만 둔다. 토스트는 toast() 로 띄운다 (toast-store.ts).

   - popover="manual" 로 top layer 에 올리고, 새 토스트가 생길 때마다
     다시 띄워서 열린 Modal(<dialog>) 위에도 보이게 한다.
   - 영역에 마우스를 올리거나 포커스가 들어가면, 또는 탭이 숨겨지면
     자동 닫힘 타이머가 멈춘다.
   ========================================================================= */

/** toast-out 애니메이션 길이와 맞춘다 */
const EXIT_DURATION = 160;

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const ref = useRef<HTMLElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const paused = hovered || focused || hidden;

  // 라이브 영역이 항상 존재해야 스크린 리더가 새 토스트를 읽는다 → 마운트 때부터 띄워 둔다
  const latestId = toasts.at(-1)?.id;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // 새 토스트가 생기면 top layer 의 맨 위로 다시 올린다
    if (el.matches(":popover-open")) el.hidePopover();
    el.showPopover();
  }, [latestId]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return (
    <section
      ref={ref}
      popover="manual"
      aria-label="알림"
      className={cn(
        "pointer-events-none fixed top-auto right-4 bottom-4 left-4 m-0 w-auto overflow-visible border-0 bg-transparent p-0",
        "sm:right-6 sm:bottom-6 sm:left-auto sm:w-96",
      )}
    >
      <ol
        aria-live="polite"
        className="flex flex-col gap-2"
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
        }}
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} paused={paused} />
        ))}
      </ol>
    </section>
  );
}

/* ---- Item --------------------------------------------------------------- */

function ToastItem({ toast, paused }: { toast: ToastData; paused: boolean }) {
  const dismiss = useToastStore((s) => s.dismiss);
  const remove = useToastStore((s) => s.remove);
  const { id, open, duration, tone, title } = toast;
  const remaining = useRef(duration);

  // 내용이 바뀌면 (예: 로딩 → 완료) 타이머를 처음부터 다시 잰다
  useEffect(() => {
    remaining.current = duration;
  }, [duration, tone, title]);

  // 자동 닫힘. 멈췄다가 재개하면 남은 시간만큼만 기다린다.
  useEffect(() => {
    if (!open || paused || !Number.isFinite(remaining.current)) return;
    const start = Date.now();
    const timer = window.setTimeout(() => dismiss(id), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current -= Date.now() - start;
    };
  }, [id, open, paused, dismiss, duration, tone, title]);

  // 닫히면 퇴장 애니메이션 후 스토어에서 제거
  useEffect(() => {
    if (open) return;
    const timer = window.setTimeout(() => remove(id), EXIT_DURATION);
    return () => window.clearTimeout(timer);
  }, [id, open, remove]);

  return (
    <li
      role={tone === "danger" ? "alert" : "status"}
      aria-atomic
      data-state={open ? "open" : "closed"}
      data-tone={tone}
      className={cn(
        "toast pointer-events-auto flex items-start gap-3 rounded-card border bg-surface py-3 pr-2 pl-4 text-foreground shadow-floating",
        tone === "danger" ? "border-danger/40" : "border-border",
      )}
    >
      <ToastIcon tone={tone} />

      <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-0.5">
        <p className="text-small font-medium">{title}</p>
        {toast.description && (
          <p className="text-small text-foreground-muted">
            {toast.description}
          </p>
        )}
      </div>

      {toast.action && (
        <Button
          size="sm"
          variant="secondary"
          className="mt-px"
          onClick={() => {
            toast.action?.onClick();
            dismiss(id);
          }}
        >
          {toast.action.label}
        </Button>
      )}

      <button
        type="button"
        aria-label="알림 닫기"
        onClick={() => dismiss(id)}
        className="grid size-8 shrink-0 place-items-center rounded-control text-foreground-subtle transition-colors duration-120 hover:bg-surface-sunken hover:text-foreground"
      >
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="size-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
        >
          <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
        </svg>
      </button>
    </li>
  );
}

function ToastIcon({ tone }: { tone: ToastTone }) {
  if (tone === "neutral") return null;

  if (tone === "loading") {
    return (
      <span
        aria-hidden
        className="mt-1 size-4 shrink-0 animate-spin rounded-full border-2 border-foreground-subtle border-r-transparent"
      />
    );
  }

  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn(
        "mt-1 size-4 shrink-0",
        tone === "success" ? "text-success" : "text-danger",
      )}
    >
      <circle cx="8" cy="8" r="6.5" />
      {tone === "success" ? (
        <path d="M5.25 8.25l1.9 1.75 3.6-4" />
      ) : (
        <path d="M8 4.75v3.75M8 11.1v.15" />
      )}
    </svg>
  );
}
