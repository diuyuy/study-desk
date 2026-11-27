"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ModalSize = "sm" | "md" | "lg";

const sizes: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** 하단 버튼 영역 */
  footer?: ReactNode;
  size?: ModalSize;
  /** 바깥(백드롭) 클릭 시 닫기 여부 */
  dismissOnBackdrop?: boolean;
  className?: string;
  children?: ReactNode;
};

/**
 * 네이티브 <dialog> 기반 모달.
 * showModal() 덕분에 포커스 가두기, Esc 닫기, 배경 비활성화(inert)를 브라우저가 처리한다.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  footer,
  size = "md",
  dismissOnBackdrop = true,
  className,
  children,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(e) => {
        // Esc: 상태는 부모가 소유하므로 기본 닫기를 막고 onClose 에 위임
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (dismissOnBackdrop && e.target === e.currentTarget) onClose();
      }}
      className={cn(
        "modal m-auto w-[calc(100%-2rem)] rounded-dialog border border-border bg-surface p-0 text-foreground shadow-floating",
        sizes[size],
        className,
      )}
    >
      <div className="flex max-h-[calc(100dvh-4rem)] flex-col">
        <header className="flex items-start gap-4 px-6 pt-6 pb-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 id={titleId} className="font-display text-h3 font-semibold">
              {title}
            </h2>
            {description && (
              <p
                id={descriptionId}
                className="text-small text-foreground-muted"
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="-mt-1 -mr-2 grid size-9 shrink-0 place-items-center rounded-control text-foreground-muted transition-colors hover:bg-surface-sunken hover:text-foreground"
          >
            <svg
              aria-hidden
              viewBox="0 0 16 16"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
            >
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
            </svg>
          </button>
        </header>

        {children && (
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
            {children}
          </div>
        )}

        {footer && (
          <footer className="flex flex-col-reverse gap-2 border-t border-border px-6 py-4 sm:flex-row sm:justify-end">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
}
