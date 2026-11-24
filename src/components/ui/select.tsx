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

/* =========================================================================
   Select
   -------------------------------------------------------------------------
   shadcn/ui(Radix) 와 같은 조합형 API 를 외부 의존성 없이 구현한다.

   <Select value={v} onValueChange={setV} name="status">
     <SelectTrigger id="status"><SelectValue placeholder="상태 선택" /></SelectTrigger>
     <SelectContent>
       <SelectItem value="todo">할 일</SelectItem>
       <SelectItem value="done">완료</SelectItem>
     </SelectContent>
   </Select>

   - WAI-ARIA "select-only combobox" 패턴: 포커스는 트리거에 머물고
     aria-activedescendant 로 활성 옵션을 가리킨다.
   - 목록은 popover="manual" 로 top layer 에 띄워 Modal(<dialog>)이나
     overflow 컨테이너 안에서도 잘리지 않는다.
   - 닫혀 있을 때도 옵션은 마운트된 채로 숨겨져 있어서 SelectValue 가
     선택된 항목의 라벨을 보여줄 수 있다.
   ========================================================================= */

type SelectContextValue = {
  value: string | undefined;
  select: (value: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  disabled: boolean;
  invalid: boolean;
  listboxId: string;
  activeId: string | null;
  setActiveId: (id: string | null) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  labels: Map<string, ReactNode>;
  registerItem: (value: string, label: ReactNode) => () => void;
};

const SelectContext = createContext<SelectContextValue | null>(null);

function useSelectContext(component: string) {
  const ctx = use(SelectContext);
  if (!ctx) throw new Error(`<${component}> 는 <Select> 안에서 사용해야 합니다.`);
  return ctx;
}

/** 열린 목록 안의 선택 가능한 옵션들 (DOM 순서) */
function getOptions(content: HTMLElement | null) {
  if (!content) return [];
  return Array.from(
    content.querySelectorAll<HTMLElement>('[role="option"]:not([aria-disabled="true"])'),
  );
}

/* ---- Root --------------------------------------------------------------- */

export type SelectProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  invalid?: boolean;
  /** 지정하면 폼 제출용 hidden input 을 함께 렌더링한다 */
  name?: string;
  children: ReactNode;
};

export function Select({
  value: valueProp,
  defaultValue,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  invalid = false,
  name,
  children,
}: SelectProps) {
  const [innerValue, setInnerValue] = useState(defaultValue);
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const value = valueProp !== undefined ? valueProp : innerValue;
  const open = openProp !== undefined ? openProp : innerOpen;

  const [activeId, setActiveId] = useState<string | null>(null);
  const [labels, setLabels] = useState(() => new Map<string, ReactNode>());
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInnerOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  const select = useCallback(
    (next: string) => {
      if (valueProp === undefined) setInnerValue(next);
      if (next !== value) onValueChange?.(next);
      setOpen(false);
    },
    [valueProp, value, onValueChange, setOpen],
  );

  // SelectValue 가 선택된 항목의 라벨을 보여줄 수 있도록 항목별 라벨을 모은다
  const registerItem = useCallback((itemValue: string, label: ReactNode) => {
    setLabels((prev) =>
      prev.get(itemValue) === label ? prev : new Map(prev).set(itemValue, label),
    );
    return () => {
      setLabels((prev) => {
        const next = new Map(prev);
        next.delete(itemValue);
        return next;
      });
    };
  }, []);

  return (
    <SelectContext
      value={{
        value,
        select,
        open,
        setOpen: disabled ? () => {} : setOpen,
        disabled,
        invalid,
        listboxId,
        activeId,
        setActiveId,
        triggerRef,
        contentRef,
        labels,
        registerItem,
      }}
    >
      {children}
      {name && <input type="hidden" name={name} value={value ?? ""} />}
    </SelectContext>
  );
}

/* ---- Trigger ------------------------------------------------------------ */

export type SelectTriggerProps = Omit<ComponentProps<"button">, "value">;

export function SelectTrigger({
  className,
  children,
  onClick,
  onKeyDown,
  ...props
}: SelectTriggerProps) {
  const {
    open,
    setOpen,
    select,
    activeId,
    setActiveId,
    contentRef,
    triggerRef,
    value,
    disabled,
    invalid,
    listboxId,
  } = useSelectContext("SelectTrigger");
  const typeahead = useRef({ query: "", timer: 0 });

  const move = (dir: "first" | "last" | "next" | "prev") => {
    const options = getOptions(contentRef.current);
    if (options.length === 0) return;
    const current = options.findIndex((o) => o.id === activeId);
    let index: number;
    if (dir === "first") index = 0;
    else if (dir === "last") index = options.length - 1;
    else if (current === -1) index = dir === "next" ? 0 : options.length - 1;
    else index = Math.min(Math.max(current + (dir === "next" ? 1 : -1), 0), options.length - 1);
    setActiveId(options[index].id);
  };

  const runTypeahead = (char: string) => {
    const state = typeahead.current;
    window.clearTimeout(state.timer);
    state.query += char.toLowerCase();
    state.timer = window.setTimeout(() => (state.query = ""), 500);

    const options = getOptions(contentRef.current);
    // 같은 글자를 반복 입력하면 해당 글자로 시작하는 항목을 순환
    const repeated = state.query.split("").every((c) => c === state.query[0]);
    const query = repeated ? state.query[0] : state.query;
    const currentId = open ? activeId : options.find((o) => o.dataset.value === value)?.id;
    const start = options.findIndex((o) => o.id === currentId);
    const ordered = [...options.slice(start + 1), ...options.slice(0, start + 1)];
    const candidates = repeated ? ordered : [...options.slice(start), ...options.slice(0, start)];
    const match = candidates.find((o) =>
      (o.dataset.textValue ?? o.textContent ?? "").trim().toLowerCase().startsWith(query),
    );
    if (!match) return;
    if (open) setActiveId(match.id);
    else select(match.dataset.value!);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || disabled) return;

    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
        runTypeahead(e.key);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        move(e.altKey ? "last" : "next");
        break;
      case "ArrowUp":
        e.preventDefault();
        move(e.altKey ? "first" : "prev");
        break;
      case "Home":
      case "PageUp":
        e.preventDefault();
        move("first");
        break;
      case "End":
      case "PageDown":
        e.preventDefault();
        move("last");
        break;
      case "Enter":
      case " ": {
        e.preventDefault();
        if (e.key === " " && typeahead.current.query) {
          runTypeahead(" ");
          break;
        }
        const active = activeId ? document.getElementById(activeId) : null;
        if (active?.dataset.value !== undefined) select(active.dataset.value);
        else setOpen(false);
        break;
      }
      case "Escape":
        // Modal 안에서 Esc 가 dialog 까지 닫지 않도록 막는다
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
          runTypeahead(e.key);
        }
    }
  };

  return (
    <button
      ref={triggerRef}
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={listboxId}
      aria-activedescendant={open && activeId ? activeId : undefined}
      aria-invalid={invalid || undefined}
      disabled={disabled}
      data-state={open ? "open" : "closed"}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) setOpen(!open);
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        "flex h-10 w-full items-center justify-between gap-2 rounded-control border bg-surface pr-2.5 pl-3 text-left text-body text-foreground",
        "transition-[border-color,box-shadow] duration-[120ms]",
        "focus-visible:border-interactive focus-visible:ring-3 focus-visible:ring-interactive-wash focus-visible:outline-none",
        "disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-foreground-subtle",
        invalid
          ? "border-danger focus-visible:border-danger focus-visible:ring-danger-wash"
          : "border-border-strong hover:border-foreground-subtle",
        open && !invalid && "border-interactive ring-3 ring-interactive-wash",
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
        className={cn(
          "size-4 shrink-0 text-foreground-muted transition-transform duration-[120ms]",
          open && "rotate-180",
        )}
      >
        <path d="M4 6l4 4 4-4" />
      </svg>
    </button>
  );
}

/* ---- Value -------------------------------------------------------------- */

export type SelectValueProps = Omit<ComponentProps<"span">, "children"> & {
  placeholder?: ReactNode;
};

export function SelectValue({ placeholder, className, ...props }: SelectValueProps) {
  const { value, labels } = useSelectContext("SelectValue");
  const hasValue = value !== undefined && value !== "";

  return (
    <span
      className={cn("min-w-0 flex-1 truncate", !hasValue && "text-foreground-subtle", className)}
      {...props}
    >
      {hasValue ? labels.get(value) : placeholder}
    </span>
  );
}

/* ---- Content ------------------------------------------------------------ */

const VIEWPORT_GAP = 8;
const TRIGGER_GAP = 4;
const MAX_HEIGHT = 320;

export type SelectContentProps = ComponentProps<"div">;

export function SelectContent({ className, children, style, ...props }: SelectContentProps) {
  const { open, setOpen, value, listboxId, activeId, setActiveId, triggerRef, contentRef } =
    useSelectContext("SelectContent");

  // 트리거 기준으로 위치 계산. 아래 공간이 부족하면 위로 뒤집는다.
  const position = useCallback(() => {
    const trigger = triggerRef.current;
    const content = contentRef.current;
    if (!trigger || !content) return;

    const rect = trigger.getBoundingClientRect();
    content.style.minWidth = `${rect.width}px`;
    content.style.maxHeight = "";
    const naturalHeight = Math.min(content.scrollHeight, MAX_HEIGHT);

    const below = window.innerHeight - rect.bottom - TRIGGER_GAP - VIEWPORT_GAP;
    const above = rect.top - TRIGGER_GAP - VIEWPORT_GAP;
    const placeBelow = below >= naturalHeight || below >= above;
    const maxHeight = Math.min(MAX_HEIGHT, placeBelow ? below : above);
    const height = Math.min(naturalHeight, maxHeight);

    const width = content.offsetWidth;
    const left = Math.min(
      Math.max(rect.left, VIEWPORT_GAP),
      window.innerWidth - width - VIEWPORT_GAP,
    );

    content.style.maxHeight = `${maxHeight}px`;
    content.style.left = `${Math.max(left, VIEWPORT_GAP)}px`;
    content.style.top = `${placeBelow ? rect.bottom + TRIGGER_GAP : rect.top - TRIGGER_GAP - height}px`;
    content.dataset.side = placeBelow ? "bottom" : "top";
  }, [triggerRef, contentRef]);

  // 열기/닫기 + 열릴 때 선택된 항목을 활성화
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    if (open) {
      if (!content.matches(":popover-open")) content.showPopover();
      position();
      const options = getOptions(content);
      const selected = options.find((o) => o.dataset.value === value) ?? options[0];
      setActiveId(selected?.id ?? null);
    } else {
      if (content.matches(":popover-open")) content.hidePopover();
      setActiveId(null);
    }
    // value 는 열리는 순간의 값만 필요하다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // 열려 있는 동안: 바깥 클릭으로 닫기, 스크롤/리사이즈 시 위치 갱신
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || contentRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onScroll = (e: Event) => {
      if (contentRef.current?.contains(e.target as Node)) return;
      position();
    };

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, setOpen, position, triggerRef, contentRef]);

  // 키보드로 이동한 항목이 보이도록 스크롤
  useEffect(() => {
    if (open && activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [open, activeId]);

  return (
    <div
      ref={contentRef}
      id={listboxId}
      role="listbox"
      popover="manual"
      tabIndex={-1}
      // 클릭해도 포커스가 트리거에 머물도록
      onMouseDown={(e) => e.preventDefault()}
      style={style}
      className={cn(
        "select-content fixed inset-auto m-0 overflow-y-auto overscroll-contain",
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

export type SelectItemProps = Omit<ComponentProps<"div">, "children"> & {
  value: string;
  disabled?: boolean;
  /** 타입어헤드 검색에 쓸 텍스트 (기본: 항목의 텍스트 내용) */
  textValue?: string;
  children: ReactNode;
};

export function SelectItem({
  value,
  disabled = false,
  textValue,
  className,
  children,
  ...props
}: SelectItemProps) {
  const { value: selectedValue, activeId, setActiveId, select, registerItem } =
    useSelectContext("SelectItem");
  const id = useId();
  const selected = selectedValue === value;
  const active = activeId === id;

  useLayoutEffect(() => registerItem(value, children), [registerItem, value, children]);

  return (
    <div
      id={id}
      role="option"
      aria-selected={selected}
      aria-disabled={disabled || undefined}
      data-value={value}
      data-text-value={textValue}
      data-active={active || undefined}
      onPointerMove={() => {
        if (!disabled && !active) setActiveId(id);
      }}
      onClick={() => {
        if (!disabled) select(value);
      }}
      className={cn(
        "relative flex min-h-9 cursor-default items-center gap-2 rounded-control py-1.5 pr-8 pl-2.5 text-small select-none",
        active && "bg-interactive-wash",
        selected && "font-medium",
        disabled && "text-foreground-subtle",
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {selected && (
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="absolute right-2.5 size-3.5 text-interactive"
        >
          <path d="M3 8.5l3.25 3L13 4.5" />
        </svg>
      )}
    </div>
  );
}

/* ---- Group / Label / Separator ------------------------------------------ */

const GroupContext = createContext<string | undefined>(undefined);

export function SelectGroup({ children, ...props }: ComponentProps<"div">) {
  const labelId = useId();
  return (
    <GroupContext value={labelId}>
      <div role="group" aria-labelledby={labelId} {...props}>
        {children}
      </div>
    </GroupContext>
  );
}

export function SelectLabel({ className, ...props }: ComponentProps<"div">) {
  const labelId = use(GroupContext);
  return (
    <div
      id={labelId}
      className={cn(
        "px-2.5 pt-2 pb-1 text-caption font-medium text-foreground-subtle",
        className,
      )}
      {...props}
    />
  );
}

export function SelectSeparator({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="separator"
      aria-hidden
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}
