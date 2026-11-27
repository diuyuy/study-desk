"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { cn } from "@/lib/cn";
import { getOptions, positionPopover } from "./listbox-utils";

/* =========================================================================
   Combobox
   -------------------------------------------------------------------------
   자유 입력 + 자동완성 목록. 입력값과 후보 필터링은 사용하는 쪽이 관리한다.

   <Combobox open={open} onOpenChange={setOpen} onSelect={add}>
     <ComboboxAnchor>              // 선택: 목록 위치 기준 (기본은 input)
       <ComboboxInput value={q} onChange={(e) => setQ(e.target.value)} />
     </ComboboxAnchor>
     <ComboboxContent>
       {filtered.map((s) => <ComboboxItem key={s} value={s}>{s}</ComboboxItem>)}
     </ComboboxContent>
   </Combobox>

   - WAI-ARIA "editable combobox with list autocomplete" 패턴: 포커스는
     input 에 머물고 aria-activedescendant 로 활성 옵션을 가리킨다.
   - 자동 선택은 하지 않는다. 방향키로 옵션을 고른 상태에서만 Enter 가
     옵션을 선택하고, 그 외의 Enter 는 input 의 onKeyDown 으로 넘어간다.
   - 옵션이 하나도 없으면 open 이어도 목록을 띄우지 않는다.
   ========================================================================= */

type ComboboxContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  select: (value: string) => void;
  listboxId: string;
  activeId: string | null;
  setActiveId: (id: string | null) => void;
  anchorRef: RefObject<HTMLDivElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
};

const ComboboxContext = createContext<ComboboxContextValue | null>(null);

function useComboboxContext(component: string) {
  const ctx = use(ComboboxContext);
  if (!ctx)
    throw new Error(`<${component}> 는 <Combobox> 안에서 사용해야 합니다.`);
  return ctx;
}

/* ---- Root --------------------------------------------------------------- */

export type ComboboxProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** 옵션을 클릭하거나 Enter 로 골랐을 때 */
  onSelect?: (value: string) => void;
  children: ReactNode;
};

export function Combobox({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onSelect,
  children,
}: ComboboxProps) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const open = openProp !== undefined ? openProp : innerOpen;

  const [activeId, setActiveId] = useState<string | null>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInnerOpen(next);
      if (next !== open) onOpenChange?.(next);
    },
    [openProp, open, onOpenChange],
  );

  const select = useCallback(
    (value: string) => {
      onSelect?.(value);
      setOpen(false);
    },
    [onSelect, setOpen],
  );

  return (
    <ComboboxContext
      value={{
        open,
        setOpen,
        select,
        listboxId,
        activeId,
        setActiveId,
        anchorRef,
        inputRef,
        contentRef,
      }}
    >
      {children}
    </ComboboxContext>
  );
}

/* ---- Anchor ------------------------------------------------------------- */

/** 목록 위치의 기준이 되는 영역. 없으면 input 기준으로 띄운다. */
export function ComboboxAnchor(props: Omit<ComponentProps<"div">, "ref">) {
  const { anchorRef } = useComboboxContext("ComboboxAnchor");
  return <div ref={anchorRef} {...props} />;
}

/* ---- Input -------------------------------------------------------------- */

export type ComboboxInputProps = Omit<ComponentProps<"input">, "ref">;

export function ComboboxInput({
  onChange,
  onKeyDown,
  onClick,
  onBlur,
  ...props
}: ComboboxInputProps) {
  const {
    open,
    setOpen,
    select,
    listboxId,
    activeId,
    setActiveId,
    inputRef,
    contentRef,
  } = useComboboxContext("ComboboxInput");

  const move = (dir: "next" | "prev") => {
    const options = getOptions(contentRef.current);
    if (options.length === 0) return;
    const current = options.findIndex((o) => o.id === activeId);
    if (dir === "next") {
      setActiveId(options[Math.min(current + 1, options.length - 1)].id);
    } else if (current === -1) {
      setActiveId(options[options.length - 1].id);
    } else if (current === 0) {
      // 첫 옵션에서 위로 가면 input 으로 돌아온다 (활성 옵션 없음)
      setActiveId(null);
    } else {
      setActiveId(options[current - 1].id);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // 한글 조합 중 키 입력은 조합용이므로 건드리지 않는다
    if (e.nativeEvent.isComposing) {
      onKeyDown?.(e);
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) setOpen(true);
        else move("next");
        return;
      case "ArrowUp":
        e.preventDefault();
        if (!open) setOpen(true);
        else move("prev");
        return;
      case "Enter": {
        const active =
          open && activeId ? document.getElementById(activeId) : null;
        if (active?.dataset.value !== undefined) {
          e.preventDefault();
          select(active.dataset.value);
          return;
        }
        break;
      }
      case "Escape":
        if (open) {
          // Modal 안에서 Esc 가 dialog 까지 닫지 않도록 막는다
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
          return;
        }
        break;
      case "Tab":
        setOpen(false);
        break;
    }
    onKeyDown?.(e);
  };

  return (
    <input
      ref={inputRef}
      type="text"
      role="combobox"
      autoComplete="off"
      aria-autocomplete="list"
      aria-expanded={open}
      aria-controls={listboxId}
      aria-activedescendant={open && activeId ? activeId : undefined}
      onChange={(e) => {
        onChange?.(e);
        setOpen(true);
      }}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) setOpen(true);
      }}
      onBlur={(e) => {
        onBlur?.(e);
        setOpen(false);
      }}
      onKeyDown={handleKeyDown}
      {...props}
    />
  );
}

/* ---- Content ------------------------------------------------------------ */

export type ComboboxContentProps = Omit<ComponentProps<"div">, "ref">;

export function ComboboxContent({
  className,
  children,
  ...props
}: ComboboxContentProps) {
  const {
    open,
    listboxId,
    activeId,
    setActiveId,
    anchorRef,
    inputRef,
    contentRef,
  } = useComboboxContext("ComboboxContent");

  const position = useCallback(() => {
    const anchor = anchorRef.current ?? inputRef.current;
    const content = contentRef.current;
    if (anchor && content) positionPopover(anchor, content);
  }, [anchorRef, inputRef, contentRef]);

  // 매 렌더마다: 옵션 유무에 따라 띄우거나 숨기고, 필터링으로 사라진 활성 옵션을 정리
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const options = getOptions(content);
    const visible = open && options.length > 0;
    const shown = content.matches(":popover-open");

    if (visible) {
      if (!shown) content.showPopover();
      position();
    } else if (shown) {
      content.hidePopover();
    }

    if (activeId && (!visible || !options.some((o) => o.id === activeId))) {
      setActiveId(null);
    }
  });

  // 열려 있는 동안 스크롤/리사이즈 시 위치 갱신
  useEffect(() => {
    if (!open) return;
    const onScroll = (e: Event) => {
      if (contentRef.current?.contains(e.target as Node)) return;
      position();
    };
    window.addEventListener("resize", position);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, position, contentRef]);

  // 키보드로 이동한 항목이 보이도록 스크롤
  useEffect(() => {
    if (open && activeId)
      document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [open, activeId]);

  return (
    <div
      ref={contentRef}
      id={listboxId}
      role="listbox"
      popover="manual"
      tabIndex={-1}
      // 클릭해도 포커스가 input 에 머물도록 (blur 로 닫히지 않게)
      onMouseDown={(e) => e.preventDefault()}
      className={cn(
        "fixed inset-auto m-0 overflow-y-auto overscroll-contain",
        "rounded-card border border-border bg-surface p-1 text-foreground shadow-lifted",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/* ---- Item --------------------------------------------------------------- */

export type ComboboxItemProps = Omit<ComponentProps<"div">, "children"> & {
  value: string;
  disabled?: boolean;
  children: ReactNode;
};

export function ComboboxItem({
  value,
  disabled = false,
  className,
  children,
  ...props
}: ComboboxItemProps) {
  const { activeId, setActiveId, select } = useComboboxContext("ComboboxItem");
  const id = useId();
  const active = activeId === id;

  return (
    <div
      id={id}
      role="option"
      aria-selected={active}
      aria-disabled={disabled || undefined}
      data-value={value}
      data-active={active || undefined}
      onPointerMove={() => {
        if (!disabled && !active) setActiveId(id);
      }}
      onClick={() => {
        if (!disabled) select(value);
      }}
      className={cn(
        "flex min-h-9 cursor-default items-center gap-2 rounded-control px-2.5 py-1.5 text-small select-none",
        active && "bg-interactive-wash",
        disabled && "text-foreground-subtle",
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </div>
  );
}
