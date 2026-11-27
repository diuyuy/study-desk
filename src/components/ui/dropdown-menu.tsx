"use client";

import {
  cloneElement,
  createContext,
  isValidElement,
  use,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { cn } from "@/lib/cn";

/* =========================================================================
   DropdownMenu
   -------------------------------------------------------------------------
   shadcn/ui(Radix) 와 같은 조합형 API 를 외부 의존성 없이 구현한다.

   <DropdownMenu>
     <DropdownMenuTrigger asChild>
       <Button variant="ghost" size="icon" aria-label="더보기">…</Button>
     </DropdownMenuTrigger>
     <DropdownMenuContent align="end">
       <DropdownMenuLabel>노트</DropdownMenuLabel>
       <DropdownMenuItem onSelect={rename}>
         이름 변경 <DropdownMenuShortcut>⌘R</DropdownMenuShortcut>
       </DropdownMenuItem>
       <DropdownMenuSeparator />
       <DropdownMenuItem variant="danger" onSelect={remove}>삭제</DropdownMenuItem>
     </DropdownMenuContent>
   </DropdownMenu>

   - WAI-ARIA "menu button" 패턴: 열리면 실제 포커스가 메뉴 항목으로
     이동한다(roving focus). 방향키/Home/End/타입어헤드로 이동, Enter/Space
     로 실행, Esc 로 닫고 트리거로 포커스를 되돌린다.
   - 메뉴는 popover="manual" 로 top layer 에 띄워 Modal(<dialog>)이나
     overflow 컨테이너 안에서도 잘리지 않는다.
   - onSelect 안에서 e.preventDefault() 를 호출하면 메뉴가 닫히지 않는다.
   - 서브메뉴: DropdownMenuSub / SubTrigger / SubContent. 호버 또는
     →/Enter/Space 로 열고 ← 로 닫는다. 서브메뉴 content 는 DOM 상 부모
     메뉴 안에 있어서 바깥 클릭·포인터 이탈 판정이 자연스럽게 이어진다.
   ========================================================================= */

type DropdownMenuContextValue = {
  open: boolean;
  setOpen: (open: boolean, options?: { restoreFocus?: boolean }) => void;
  triggerId: string;
  contentId: string;
  triggerRef: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  /** 열릴 때 포커스할 항목 ("first" | "last") — 키보드로 열었을 때만 지정 */
  initialFocusRef: RefObject<"first" | "last" | null>;
};

const DropdownMenuContext = createContext<DropdownMenuContextValue | null>(
  null,
);

function useDropdownMenuContext(component: string) {
  const ctx = use(DropdownMenuContext);
  if (!ctx)
    throw new Error(`<${component}> 는 <DropdownMenu> 안에서 사용해야 합니다.`);
  return ctx;
}

const ITEM_SELECTOR = '[role^="menuitem"]:not([aria-disabled="true"])';

function getItems(content: HTMLElement | null) {
  if (!content) return [];
  // 중첩된 서브메뉴의 항목은 제외하고 이 메뉴에 직접 속한 항목만
  return Array.from(
    content.querySelectorAll<HTMLElement>(ITEM_SELECTOR),
  ).filter((el) => el.closest('[role="menu"]') === content);
}

/* ---- Root --------------------------------------------------------------- */

export type DropdownMenuProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
};

export function DropdownMenu({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
}: DropdownMenuProps) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const open = openProp !== undefined ? openProp : innerOpen;

  const triggerRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const initialFocusRef = useRef<"first" | "last" | null>(null);
  const triggerId = useId();
  const contentId = useId();

  const setOpen = useCallback(
    (next: boolean, { restoreFocus = true } = {}) => {
      if (openProp === undefined) setInnerOpen(next);
      onOpenChange?.(next);
      if (!next && restoreFocus) triggerRef.current?.focus();
    },
    [openProp, onOpenChange],
  );

  return (
    <DropdownMenuContext
      value={{
        open,
        setOpen,
        triggerId,
        contentId,
        triggerRef,
        contentRef,
        initialFocusRef,
      }}
    >
      {children}
    </DropdownMenuContext>
  );
}

/* ---- Trigger ------------------------------------------------------------ */

export type DropdownMenuTriggerProps = ComponentProps<"button"> & {
  /** true 면 버튼을 렌더링하지 않고 유일한 자식 요소에 트리거 동작을 입힌다 */
  asChild?: boolean;
};

type TriggerChildProps = {
  ref?: Ref<HTMLElement>;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
};

function setRef<T>(ref: Ref<T> | undefined, node: T | null) {
  if (typeof ref === "function") ref(node);
  else if (ref) (ref as { current: T | null }).current = node;
}

export function DropdownMenuTrigger({
  asChild = false,
  className,
  children,
  onClick,
  onKeyDown,
  ...props
}: DropdownMenuTriggerProps) {
  const { open, setOpen, triggerId, contentId, triggerRef, initialFocusRef } =
    useDropdownMenuContext("DropdownMenuTrigger");

  const handleClick = (e: MouseEvent<HTMLElement>) => {
    if (e.defaultPrevented) return;
    initialFocusRef.current = null;
    setOpen(!open, { restoreFocus: false });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.defaultPrevented) return;
    if (["Enter", " ", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      initialFocusRef.current = "first";
      setOpen(true);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      initialFocusRef.current = "last";
      setOpen(true);
    }
  };

  // asChild 일 때 자식의 기존 ref 도 함께 유지한다
  const childRef =
    asChild && isValidElement<TriggerChildProps>(children)
      ? children.props.ref
      : undefined;
  const composedRef = useCallback(
    (node: HTMLElement | null) => {
      setRef(triggerRef, node);
      setRef(childRef, node);
    },
    [triggerRef, childRef],
  );

  const triggerProps = {
    id: triggerId,
    "aria-haspopup": "menu" as const,
    "aria-expanded": open,
    "aria-controls": open ? contentId : undefined,
    "data-state": open ? "open" : "closed",
  };

  if (asChild && isValidElement<TriggerChildProps>(children)) {
    const child = children as ReactElement<TriggerChildProps>;
    // cloneElement 로 ref 를 넘기는 것은 렌더 중 ref 접근이 아니다 (컴파일러 오탐)
    // eslint-disable-next-line react-hooks/refs
    return cloneElement(child, {
      ...triggerProps,
      ref: composedRef,
      onClick: (e: MouseEvent<HTMLElement>) => {
        child.props.onClick?.(e);
        handleClick(e);
      },
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        child.props.onKeyDown?.(e);
        handleKeyDown(e);
      },
    } as TriggerChildProps);
  }

  return (
    <button
      ref={composedRef}
      type="button"
      {...triggerProps}
      onClick={(e) => {
        onClick?.(e);
        handleClick(e);
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        handleKeyDown(e);
      }}
      className={className}
      {...props}
    >
      {children}
    </button>
  );
}

/* ---- Menu panel (Content / SubContent 공통) ----------------------------- */

const VIEWPORT_GAP = 8;

/** 지금 렌더링 중인 메뉴 단계. DropdownMenuSub 가 부모 메뉴를 알아내는 데 쓴다. */
type MenuLevelValue = {
  open: boolean;
  contentRef: RefObject<HTMLDivElement | null>;
};

const MenuLevelContext = createContext<MenuLevelValue | null>(null);

type MenuPanelProps = ComponentProps<"div"> & {
  menuRef: RefObject<HTMLDivElement | null>;
  open: boolean;
  labelledBy: string;
  initialFocusRef: RefObject<"first" | "last" | null>;
  position: () => void;
  /** 열릴 때 지정된 항목이 없으면 메뉴 자체에 포커스를 줄지 여부 */
  focusOnOpen: boolean;
  /** Esc / Tab: 메뉴 전체를 닫는다 */
  onDismiss: () => void;
};

/** popover 열기/닫기, 위치 갱신, 키보드 이동, 타입어헤드를 담당하는 메뉴 표면 */
function MenuPanel({
  menuRef,
  open,
  labelledBy,
  initialFocusRef,
  position,
  focusOnOpen,
  onDismiss,
  className,
  children,
  onKeyDown,
  onPointerLeave,
  ...props
}: MenuPanelProps) {
  const typeahead = useRef({ query: "", timer: 0 });

  // 열기/닫기 + 초기 포커스
  useLayoutEffect(() => {
    const content = menuRef.current;
    if (!content) return;

    if (open) {
      if (!content.matches(":popover-open")) content.showPopover();
      position();
      const items = getItems(content);
      const target =
        initialFocusRef.current === "first"
          ? items[0]
          : initialFocusRef.current === "last"
            ? items.at(-1)
            : undefined;
      if (target) target.focus({ preventScroll: true });
      else if (focusOnOpen) content.focus({ preventScroll: true });
      initialFocusRef.current = null;
    } else if (content.matches(":popover-open")) {
      content.hidePopover();
    }
  }, [open, position, menuRef, initialFocusRef, focusOnOpen]);

  // 열려 있는 동안 스크롤/리사이즈 시 위치 갱신
  useEffect(() => {
    if (!open) return;
    const onScroll = (e: Event) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      position();
    };
    window.addEventListener("resize", position);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, position, menuRef]);

  const focusItem = (dir: "first" | "last" | "next" | "prev") => {
    const items = getItems(menuRef.current);
    if (items.length === 0) return;
    const current = items.indexOf(document.activeElement as HTMLElement);
    let index: number;
    if (dir === "first") index = 0;
    else if (dir === "last") index = items.length - 1;
    else if (current === -1) index = dir === "next" ? 0 : items.length - 1;
    else
      index =
        (current + (dir === "next" ? 1 : -1) + items.length) % items.length;
    items[index].focus();
  };

  const runTypeahead = (char: string) => {
    const state = typeahead.current;
    window.clearTimeout(state.timer);
    state.query += char.toLowerCase();
    state.timer = window.setTimeout(() => (state.query = ""), 500);

    const items = getItems(menuRef.current);
    const repeated = state.query.split("").every((c) => c === state.query[0]);
    const query = repeated ? state.query[0] : state.query;
    const start = items.indexOf(document.activeElement as HTMLElement);
    const candidates = repeated
      ? [...items.slice(start + 1), ...items.slice(0, start + 1)]
      : [
          ...items.slice(Math.max(start, 0)),
          ...items.slice(0, Math.max(start, 0)),
        ];
    candidates
      .find((el) =>
        (el.dataset.textValue ?? el.textContent ?? "")
          .trim()
          .toLowerCase()
          .startsWith(query),
      )
      ?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // 서브메뉴에서 버블링된 이벤트는 서브메뉴가 이미 처리했다
    if (!isOwnMenuEvent(e)) return;
    onKeyDown?.(e);
    if (e.defaultPrevented) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        focusItem("next");
        break;
      case "ArrowUp":
        e.preventDefault();
        focusItem("prev");
        break;
      case "Home":
      case "PageUp":
        e.preventDefault();
        focusItem("first");
        break;
      case "End":
      case "PageDown":
        e.preventDefault();
        focusItem("last");
        break;
      case "Escape":
        // Modal 안에서 Esc 가 dialog 까지 닫지 않도록 막는다
        e.preventDefault();
        e.stopPropagation();
        onDismiss();
        break;
      case "Tab":
        e.preventDefault();
        onDismiss();
        break;
      default:
        if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
          runTypeahead(e.key);
        }
    }
  };

  return (
    <MenuLevelContext value={{ open, contentRef: menuRef }}>
      <div
        ref={menuRef}
        role="menu"
        aria-labelledby={labelledBy}
        aria-orientation="vertical"
        popover="manual"
        tabIndex={-1}
        data-state={open ? "open" : "closed"}
        onKeyDown={handleKeyDown}
        onPointerLeave={(e) => {
          onPointerLeave?.(e);
          // 이 메뉴의 항목이 하이라이트된 채로 포인터가 나가면 메뉴 자체로 포커스를
          // 옮겨 하이라이트를 지운다. 서브메뉴 쪽에 포커스가 있으면 건드리지 않는다.
          const active = document.activeElement as HTMLElement | null;
          if (active?.closest('[role="menu"]') === e.currentTarget) {
            e.currentTarget.focus({ preventScroll: true });
          }
        }}
        className={cn(
          "dropdown-menu fixed inset-auto m-0 min-w-40 overflow-y-auto overscroll-contain outline-none",
          "rounded-card border border-border bg-surface p-1 text-foreground shadow-lifted",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </MenuLevelContext>
  );
}

function isOwnMenuEvent(e: {
  target: EventTarget;
  currentTarget: EventTarget;
}) {
  return (e.target as HTMLElement).closest('[role="menu"]') === e.currentTarget;
}

/* ---- Content ------------------------------------------------------------ */

export type DropdownMenuContentProps = ComponentProps<"div"> & {
  side?: "top" | "bottom";
  align?: "start" | "center" | "end";
  /** 트리거와의 간격(px) */
  sideOffset?: number;
};

export function DropdownMenuContent({
  side = "bottom",
  align = "start",
  sideOffset = 4,
  ...props
}: DropdownMenuContentProps) {
  const {
    open,
    setOpen,
    triggerId,
    contentId,
    triggerRef,
    contentRef,
    initialFocusRef,
  } = useDropdownMenuContext("DropdownMenuContent");

  // 트리거 기준으로 위치 계산. 지정한 방향에 공간이 부족하면 반대로 뒤집는다.
  const position = useCallback(() => {
    const trigger = triggerRef.current;
    const content = contentRef.current;
    if (!trigger || !content) return;

    const rect = trigger.getBoundingClientRect();
    content.style.maxHeight = "";
    const width = content.offsetWidth;
    const height = content.offsetHeight;

    const below = window.innerHeight - rect.bottom - sideOffset - VIEWPORT_GAP;
    const above = rect.top - sideOffset - VIEWPORT_GAP;
    const placeBottom =
      side === "bottom"
        ? below >= height || below >= above
        : !(above >= height || above >= below);
    const space = placeBottom ? below : above;

    let left =
      align === "start"
        ? rect.left
        : align === "end"
          ? rect.right - width
          : rect.left + rect.width / 2 - width / 2;
    left = Math.min(
      Math.max(left, VIEWPORT_GAP),
      window.innerWidth - width - VIEWPORT_GAP,
    );

    content.style.maxHeight = `${space}px`;
    content.style.left = `${Math.max(left, VIEWPORT_GAP)}px`;
    content.style.top = `${
      placeBottom
        ? rect.bottom + sideOffset
        : rect.top - sideOffset - Math.min(height, space)
    }px`;
    content.dataset.side = placeBottom ? "bottom" : "top";
  }, [triggerRef, contentRef, side, align, sideOffset]);

  // 열려 있는 동안 바깥 클릭으로 닫기 (서브메뉴는 DOM 상 Content 안에 있다)
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        contentRef.current?.contains(target)
      )
        return;
      setOpen(false, { restoreFocus: false });
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, setOpen, triggerRef, contentRef]);

  return (
    <MenuPanel
      id={contentId}
      menuRef={contentRef}
      open={open}
      labelledBy={triggerId}
      initialFocusRef={initialFocusRef}
      position={position}
      focusOnOpen
      onDismiss={() => setOpen(false)}
      {...props}
    />
  );
}

/* ---- Sub ---------------------------------------------------------------- */

type SubContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  triggerId: string;
  contentId: string;
  triggerRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  initialFocusRef: RefObject<"first" | "last" | null>;
};

const SubContext = createContext<SubContextValue | null>(null);

function useSubContext(component: string) {
  const ctx = use(SubContext);
  if (!ctx)
    throw new Error(
      `<${component}> 는 <DropdownMenuSub> 안에서 사용해야 합니다.`,
    );
  return ctx;
}

export type DropdownMenuSubProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
};

/**
 * 서브메뉴. DropdownMenuContent(또는 다른 DropdownMenuSubContent) 안에 둔다.
 *
 * <DropdownMenuSub>
 *   <DropdownMenuSubTrigger>이동</DropdownMenuSubTrigger>
 *   <DropdownMenuSubContent>
 *     <DropdownMenuItem onSelect={…}>폴더 A</DropdownMenuItem>
 *   </DropdownMenuSubContent>
 * </DropdownMenuSub>
 */
export function DropdownMenuSub({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
}: DropdownMenuSubProps) {
  const parent = use(MenuLevelContext);
  if (!parent) {
    throw new Error(
      "<DropdownMenuSub> 는 <DropdownMenuContent> 안에서 사용해야 합니다.",
    );
  }

  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  // 부모 메뉴가 닫히면 다음에 열 때 서브메뉴가 펼쳐진 채로 나오지 않도록 초기화
  const [prevParentOpen, setPrevParentOpen] = useState(parent.open);
  if (prevParentOpen !== parent.open) {
    setPrevParentOpen(parent.open);
    if (!parent.open) setInnerOpen(false);
  }
  const open = (openProp !== undefined ? openProp : innerOpen) && parent.open;

  const triggerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const initialFocusRef = useRef<"first" | "last" | null>(null);
  const triggerId = useId();
  const contentId = useId();

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInnerOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  // 포커스가 트리거와 서브메뉴 바깥(예: 부모 메뉴의 다른 항목)으로 가면 닫는다
  useEffect(() => {
    if (!open) return;
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        contentRef.current?.contains(target)
      )
        return;
      setOpen(false);
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, [open, setOpen]);

  return (
    <SubContext
      value={{
        open,
        setOpen,
        triggerId,
        contentId,
        triggerRef,
        contentRef,
        initialFocusRef,
      }}
    >
      {children}
    </SubContext>
  );
}

export type DropdownMenuSubTriggerProps = Omit<
  ComponentProps<"div">,
  "role"
> & {
  disabled?: boolean;
  inset?: boolean;
  textValue?: string;
};

export function DropdownMenuSubTrigger({
  disabled = false,
  inset = false,
  textValue,
  className,
  children,
  onClick,
  onKeyDown,
  onPointerMove,
  ...props
}: DropdownMenuSubTriggerProps) {
  const {
    open,
    setOpen,
    triggerId,
    contentId,
    triggerRef,
    contentRef,
    initialFocusRef,
  } = useSubContext("DropdownMenuSubTrigger");

  const openSub = (focus: "first" | null) => {
    if (open) {
      if (focus) getItems(contentRef.current)[0]?.focus();
      return;
    }
    initialFocusRef.current = focus;
    setOpen(true);
  };

  return (
    <div
      ref={triggerRef}
      id={triggerId}
      role="menuitem"
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={open ? contentId : undefined}
      tabIndex={disabled ? undefined : -1}
      aria-disabled={disabled || undefined}
      data-state={open ? "open" : "closed"}
      data-text-value={textValue}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        if (disabled) return;
        if (document.activeElement !== e.currentTarget) {
          e.currentTarget.focus({ preventScroll: true });
        }
        // 호버로 열 때는 포커스를 트리거에 둔다
        openSub(null);
      }}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented && !disabled) openSub(null);
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented || disabled) return;
        if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
          e.preventDefault();
          openSub("first");
        }
      }}
      className={cn(
        itemBase,
        "data-[state=open]:bg-interactive-wash [&_svg]:text-foreground-muted",
        inset && "pl-8",
        className,
      )}
      {...props}
    >
      {children}
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="ml-auto size-3.5!"
      >
        <path d="M6 4l4 4-4 4" />
      </svg>
    </div>
  );
}

export type DropdownMenuSubContentProps = ComponentProps<"div"> & {
  /** 트리거와의 간격(px). 부모 메뉴의 안쪽 여백(5px)보다 작아야 포인터 이동 중에 닫히지 않는다 */
  sideOffset?: number;
};

export function DropdownMenuSubContent({
  sideOffset = 2,
  onKeyDown,
  ...props
}: DropdownMenuSubContentProps) {
  const { setOpen: setRootOpen } = useDropdownMenuContext(
    "DropdownMenuSubContent",
  );
  const {
    open,
    setOpen,
    triggerId,
    contentId,
    triggerRef,
    contentRef,
    initialFocusRef,
  } = useSubContext("DropdownMenuSubContent");

  // 트리거 오른쪽에 띄우고, 공간이 부족하면 왼쪽으로 뒤집는다
  const position = useCallback(() => {
    const trigger = triggerRef.current;
    const content = contentRef.current;
    if (!trigger || !content) return;

    const rect = trigger.getBoundingClientRect();
    const maxHeight = window.innerHeight - VIEWPORT_GAP * 2;
    content.style.maxHeight = `${maxHeight}px`;
    const width = content.offsetWidth;
    const height = content.offsetHeight;

    const right = window.innerWidth - rect.right - sideOffset - VIEWPORT_GAP;
    const leftSpace = rect.left - sideOffset - VIEWPORT_GAP;
    const placeRight = right >= width || right >= leftSpace;
    let left = placeRight
      ? rect.right + sideOffset
      : rect.left - sideOffset - width;
    left = Math.min(
      Math.max(left, VIEWPORT_GAP),
      window.innerWidth - width - VIEWPORT_GAP,
    );

    // 첫 항목이 트리거와 같은 높이에 오도록 안쪽 여백(p-1 + border)만큼 올린다
    let top = rect.top - 5;
    top = Math.min(
      Math.max(top, VIEWPORT_GAP),
      window.innerHeight - height - VIEWPORT_GAP,
    );

    content.style.left = `${Math.max(left, VIEWPORT_GAP)}px`;
    content.style.top = `${Math.max(top, VIEWPORT_GAP)}px`;
    content.dataset.side = placeRight ? "right" : "left";
  }, [triggerRef, contentRef, sideOffset]);

  return (
    <MenuPanel
      id={contentId}
      menuRef={contentRef}
      open={open}
      labelledBy={triggerId}
      initialFocusRef={initialFocusRef}
      position={position}
      focusOnOpen={false}
      onDismiss={() => setRootOpen(false)}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented) return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
      {...props}
    />
  );
}

/* ---- Item --------------------------------------------------------------- */

type BaseItemProps = Omit<ComponentProps<"div">, "onSelect" | "role"> & {
  disabled?: boolean;
  /** 타입어헤드 검색에 쓸 텍스트 (기본: 항목의 텍스트 내용) */
  textValue?: string;
  /** e.preventDefault() 를 호출하면 메뉴가 닫히지 않는다 */
  onSelect?: (e: MouseEvent<HTMLDivElement>) => void;
};

const itemBase =
  "relative flex min-h-9 cursor-default items-center gap-2 rounded-control px-2.5 py-1.5 text-small outline-none select-none " +
  "focus:bg-interactive-wash aria-disabled:pointer-events-none aria-disabled:text-foreground-subtle " +
  "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0";

/** 메뉴 항목 공통 동작: 포인터 하이라이트, Enter/Space 실행, 선택 후 닫기 */
function MenuItemBase({
  role,
  disabled = false,
  textValue,
  onSelect,
  onClick,
  onKeyDown,
  onPointerMove,
  className,
  ...props
}: BaseItemProps & {
  role: "menuitem" | "menuitemcheckbox" | "menuitemradio";
}) {
  const { setOpen } = useDropdownMenuContext("DropdownMenuItem");

  return (
    <div
      role={role}
      tabIndex={disabled ? undefined : -1}
      aria-disabled={disabled || undefined}
      data-text-value={textValue}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        if (!disabled && document.activeElement !== e.currentTarget) {
          e.currentTarget.focus({ preventScroll: true });
        }
      }}
      onClick={(e) => {
        onClick?.(e);
        if (disabled) return;
        onSelect?.(e);
        if (!e.defaultPrevented) setOpen(false);
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented || disabled) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.currentTarget.click();
        }
      }}
      className={cn(itemBase, className)}
      {...props}
    />
  );
}

export type DropdownMenuItemProps = BaseItemProps & {
  variant?: "default" | "danger";
  /** 체크/라디오 항목과 들여쓰기를 맞춘다 */
  inset?: boolean;
};

export function DropdownMenuItem({
  variant = "default",
  inset = false,
  className,
  ...props
}: DropdownMenuItemProps) {
  return (
    <MenuItemBase
      role="menuitem"
      data-variant={variant}
      className={cn(
        inset && "pl-8",
        variant === "danger"
          ? "text-danger focus:bg-danger-wash [&_svg]:text-danger"
          : "[&_svg]:text-foreground-muted",
        className,
      )}
      {...props}
    />
  );
}

/* ---- Checkbox / Radio --------------------------------------------------- */

function ItemIndicator({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden
      className="absolute left-2 grid size-4 place-items-center text-interactive"
    >
      {children}
    </span>
  );
}

const CheckIcon = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-3.5!"
  >
    <path d="M3 8.5l3.25 3L13 4.5" />
  </svg>
);

export type DropdownMenuCheckboxItemProps = BaseItemProps & {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
};

export function DropdownMenuCheckboxItem({
  checked = false,
  onCheckedChange,
  onSelect,
  className,
  children,
  ...props
}: DropdownMenuCheckboxItemProps) {
  return (
    <MenuItemBase
      role="menuitemcheckbox"
      aria-checked={checked}
      onSelect={(e) => {
        onCheckedChange?.(!checked);
        onSelect?.(e);
      }}
      className={cn("pl-8", className)}
      {...props}
    >
      {checked && (
        <ItemIndicator>
          <CheckIcon />
        </ItemIndicator>
      )}
      {children}
    </MenuItemBase>
  );
}

type RadioGroupContextValue = {
  value: string | undefined;
  onValueChange?: (value: string) => void;
};

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export type DropdownMenuRadioGroupProps = ComponentProps<"div"> &
  RadioGroupContextValue;

export function DropdownMenuRadioGroup({
  value,
  onValueChange,
  ...props
}: DropdownMenuRadioGroupProps) {
  return (
    <RadioGroupContext value={{ value, onValueChange }}>
      <div role="group" {...props} />
    </RadioGroupContext>
  );
}

export type DropdownMenuRadioItemProps = BaseItemProps & { value: string };

export function DropdownMenuRadioItem({
  value,
  onSelect,
  className,
  children,
  ...props
}: DropdownMenuRadioItemProps) {
  const group = use(RadioGroupContext);
  if (!group)
    throw new Error(
      "<DropdownMenuRadioItem> 는 <DropdownMenuRadioGroup> 안에서 사용해야 합니다.",
    );
  const checked = group.value === value;

  return (
    <MenuItemBase
      role="menuitemradio"
      aria-checked={checked}
      onSelect={(e) => {
        if (!checked) group.onValueChange?.(value);
        onSelect?.(e);
      }}
      className={cn("pl-8", className)}
      {...props}
    >
      {checked && (
        <ItemIndicator>
          <span className="size-1.5 rounded-full bg-current" />
        </ItemIndicator>
      )}
      {children}
    </MenuItemBase>
  );
}

/* ---- Group / Label / Separator / Shortcut ------------------------------- */

const GroupContext = createContext<string | undefined>(undefined);

export function DropdownMenuGroup({
  children,
  ...props
}: ComponentProps<"div">) {
  const labelId = useId();
  return (
    <GroupContext value={labelId}>
      <div role="group" aria-labelledby={labelId} {...props}>
        {children}
      </div>
    </GroupContext>
  );
}

export function DropdownMenuLabel({
  inset = false,
  className,
  ...props
}: ComponentProps<"div"> & { inset?: boolean }) {
  const labelId = use(GroupContext);
  return (
    <div
      id={labelId}
      className={cn(
        "px-2.5 pt-2 pb-1 text-caption font-medium text-foreground-subtle",
        inset && "pl-8",
        className,
      )}
      {...props}
    />
  );
}

export function DropdownMenuSeparator({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      role="separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

export function DropdownMenuShortcut({
  className,
  ...props
}: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "ml-auto pl-4 text-caption tracking-wider text-foreground-subtle",
        className,
      )}
      {...props}
    />
  );
}
