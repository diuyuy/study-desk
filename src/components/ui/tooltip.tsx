"use client";

import { cn } from "@/lib/cn";
import {
  cloneElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";

/* =========================================================================
   Tooltip

   <Tooltip content="굵게" side="bottom">
     <button aria-label="굵게">…</button>
   </Tooltip>

   - 감싸는 요소 없이 유일한 자식(트리거)에 이벤트와 ref 를 직접 붙인다.
   - popover="manual" 로 top layer 에 띄워 overflow 컨테이너, 고정 바,
     Modal(<dialog>) 안에서도 잘리거나 가려지지 않는다.
   - 마우스: OPEN_DELAY 뒤에 열린다. 툴팁이 떠 있거나 방금 닫혔으면
     (툴바를 훑는 중) 지연 없이 바로 열린다. 터치에서는 띄우지 않는다.
   - 키보드: :focus-visible 일 때만 바로 열린다. 마우스 클릭으로 생긴
     포커스로는 열리지 않는다.
   - 클릭(pointerdown), Esc, 포인터 이탈, blur 로 닫힌다.
   - 트리거의 aria-label 이 content 와 같으면 aria-describedby 를 붙이지
     않는다(스크린리더가 같은 말을 두 번 읽지 않게).
   ========================================================================= */

export type TooltipSide = "top" | "right" | "bottom" | "left";

type TooltipTriggerProps = {
  ref?: Ref<HTMLElement>;
  "aria-label"?: string;
  "aria-describedby"?: string;
  onPointerEnter?: (e: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (e: PointerEvent<HTMLElement>) => void;
  onPointerDown?: (e: PointerEvent<HTMLElement>) => void;
  onFocus?: (e: FocusEvent<HTMLElement>) => void;
  onBlur?: (e: FocusEvent<HTMLElement>) => void;
};

export type TooltipProps = {
  /** 트리거가 될 유일한 자식 요소. ref 와 이벤트 핸들러를 DOM 에 전달해야 한다. */
  children: ReactElement<TooltipTriggerProps>;
  content: ReactNode;
  /** 공간이 부족하면 반대쪽으로 뒤집힌다 */
  side?: TooltipSide;
  /** 트리거와의 간격(px) */
  sideOffset?: number;
};

const OPEN_DELAY = 500;
/** 툴팁이 닫힌 뒤 이 시간 안에 다른 트리거에 올리면 지연 없이 연다 */
const SKIP_DELAY_WINDOW = 300;
const VIEWPORT_GAP = 8;

// 툴팁은 한 번에 하나만 띄운다.
let closeActive: (() => void) | null = null;
let lastClosedAt = 0;

/** 다른 툴팁이 떠 있거나 방금 닫혔으면(툴바를 훑는 중) 지연 없이 연다 */
function isWarm() {
  return closeActive !== null || Date.now() - lastClosedAt < SKIP_DELAY_WINDOW;
}

export function Tooltip({
  children,
  content,
  side = "top",
  sideOffset = 6,
}: TooltipProps) {
  const id = useId();
  // 툴팁을 붙일 곳. null 이면 닫힌 상태.
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const open = container !== null;
  const triggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | undefined>(undefined);

  const close = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setContainer(null);
  }, []);

  const show = useCallback(() => {
    window.clearTimeout(timerRef.current);
    const trigger = triggerRef.current;
    if (!trigger) return;
    if (closeActive !== close) closeActive?.();
    // 모달 <dialog> 가 열려 있으면 바깥은 inert 가 되므로 같은 dialog 안에 붙인다.
    setContainer(trigger.closest("dialog") ?? document.body);
  }, [close]);

  // 열려 있는 동안 "현재 툴팁"으로 등록하고, 닫힐 때 시각을 기록한다.
  useEffect(() => {
    if (!open) return;
    closeActive = close;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (closeActive === close) closeActive = null;
      lastClosedAt = Date.now();
    };
  }, [open, close]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // 띄우고 위치를 잡는다. 닫히면 요소째 사라지므로 hidePopover 는 필요 없다.
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    const content = contentRef.current;
    if (!open || !trigger || !content) return;

    if (!content.matches(":popover-open")) content.showPopover();
    const update = () => placeTooltip(trigger, content, side, sideOffset);
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, side, sideOffset]);

  const childProps = children.props;
  const childRef = childProps.ref;
  const ref = useCallback(
    (node: HTMLElement | null) => {
      triggerRef.current = node;
      setRef(childRef, node);
    },
    [childRef],
  );

  const describe = !(
    typeof content === "string" && content === childProps["aria-label"]
  );
  const describedBy =
    [childProps["aria-describedby"], open && describe ? id : null]
      .filter(Boolean)
      .join(" ") || undefined;

  function handlePointerEnter(e: PointerEvent<HTMLElement>) {
    childProps.onPointerEnter?.(e);
    if (e.pointerType === "touch") return;
    if (isWarm()) show();
    else timerRef.current = window.setTimeout(show, OPEN_DELAY);
  }

  function handlePointerLeave(e: PointerEvent<HTMLElement>) {
    childProps.onPointerLeave?.(e);
    close();
  }

  function handlePointerDown(e: PointerEvent<HTMLElement>) {
    childProps.onPointerDown?.(e);
    close();
  }

  function handleFocus(e: FocusEvent<HTMLElement>) {
    childProps.onFocus?.(e);
    if (e.currentTarget.matches(":focus-visible")) show();
  }

  function handleBlur(e: FocusEvent<HTMLElement>) {
    childProps.onBlur?.(e);
    close();
  }

  return (
    <>
      {/* cloneElement 로 ref 를 넘기는 것은 렌더 중 ref 접근이 아니다 (컴파일러 오탐) */}
      {/* eslint-disable-next-line react-hooks/refs */}
      {cloneElement(children, {
        ref,
        "aria-describedby": describedBy,
        onPointerEnter: handlePointerEnter,
        onPointerLeave: handlePointerLeave,
        onPointerDown: handlePointerDown,
        onFocus: handleFocus,
        onBlur: handleBlur,
      })}
      {container &&
        createPortal(
          <div
            ref={contentRef}
            id={id}
            role="tooltip"
            popover="manual"
            className={cn(
              "tooltip pointer-events-none fixed inset-auto m-0 w-max max-w-[min(16rem,calc(100vw-16px))]",
              "rounded-control border-0 bg-foreground px-2 py-1 text-caption font-medium text-surface shadow-lifted wrap-anywhere",
            )}
          >
            {content}
          </div>,
          container,
        )}
    </>
  );
}

function setRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === "function") ref(node);
  else if (ref) (ref as { current: T | null }).current = node;
}

const OPPOSITE: Record<TooltipSide, TooltipSide> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

/** 트리거 기준으로 위치를 잡는다. 지정한 쪽에 공간이 없고 반대쪽엔 있으면 뒤집는다. */
function placeTooltip(
  trigger: HTMLElement,
  content: HTMLElement,
  side: TooltipSide,
  offset: number,
) {
  const rect = trigger.getBoundingClientRect();
  const width = content.offsetWidth;
  const height = content.offsetHeight;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const fits: Record<TooltipSide, boolean> = {
    top: rect.top - offset - height >= VIEWPORT_GAP,
    bottom: rect.bottom + offset + height <= vh - VIEWPORT_GAP,
    left: rect.left - offset - width >= VIEWPORT_GAP,
    right: rect.right + offset + width <= vw - VIEWPORT_GAP,
  };
  const actual = fits[side] || !fits[OPPOSITE[side]] ? side : OPPOSITE[side];

  let top: number;
  let left: number;
  if (actual === "top" || actual === "bottom") {
    top = actual === "top" ? rect.top - offset - height : rect.bottom + offset;
    left = rect.left + rect.width / 2 - width / 2;
  } else {
    left = actual === "left" ? rect.left - offset - width : rect.right + offset;
    top = rect.top + rect.height / 2 - height / 2;
  }

  content.style.left = `${clamp(left, VIEWPORT_GAP, vw - width - VIEWPORT_GAP)}px`;
  content.style.top = `${clamp(top, VIEWPORT_GAP, vh - height - VIEWPORT_GAP)}px`;
  content.dataset.side = actual;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}
