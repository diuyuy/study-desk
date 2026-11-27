import type { ReactNode } from "react";
import { create } from "zustand";

/* =========================================================================
   Toast store
   -------------------------------------------------------------------------
   어디서든 toast() 를 호출하면 전역 스토어에 쌓이고,
   레이아웃에 한 번 둔 <Toaster /> 가 이를 그린다.

   toast("노트를 저장했어요");
   toast.success("단어 30개를 복습했어요", { description: "내일 다시 볼게요." });
   toast.error("저장하지 못했어요", { action: { label: "다시 시도", onClick: retry } });
   toast.promise(save(), { loading: "저장 중…", success: "저장했어요", error: "실패했어요" });
   ========================================================================= */

export type ToastTone = "neutral" | "success" | "danger" | "loading";

export type ToastAction = {
  label: string;
  onClick: () => void;
};

export type ToastData = {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  tone: ToastTone;
  /** 자동으로 닫히기까지의 시간(ms). Infinity 면 직접 닫을 때까지 유지 */
  duration: number;
  action?: ToastAction;
  /** false 가 되면 퇴장 애니메이션 후 제거된다 */
  open: boolean;
};

export type ToastOptions = Partial<
  Pick<ToastData, "id" | "description" | "tone" | "duration" | "action">
>;

/** 한 번에 보여줄 최대 개수. 넘치면 오래된 것부터 닫힌다. */
export const TOAST_LIMIT = 3;
const DEFAULT_DURATION = 4000;
const DANGER_DURATION = 6000;

type ToastState = {
  toasts: ToastData[];
  add: (toast: ToastData) => void;
  update: (id: string, patch: Partial<Omit<ToastData, "id">>) => void;
  /** 퇴장 애니메이션을 시작 (id 가 없으면 전부) */
  dismiss: (id?: string) => void;
  /** 스토어에서 즉시 제거 */
  remove: (id: string) => void;
};

export const useToastStore = create<ToastState>()((set) => ({
  toasts: [],
  add: (toast) =>
    set((state) => {
      // 같은 id 로 다시 호출하면 교체 (예: 로딩 → 완료)
      const rest = state.toasts.filter((t) => t.id !== toast.id);
      const next = [...rest, toast];
      const openCount = next.filter((t) => t.open).length;
      let overflow = openCount - TOAST_LIMIT;
      return {
        toasts: next.map((t) => {
          if (overflow > 0 && t.open) {
            overflow--;
            return { ...t, open: false };
          }
          return t;
        }),
      };
    }),
  update: (id, patch) =>
    set((state) => ({
      toasts: state.toasts.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    })),
  dismiss: (id) =>
    set((state) => ({
      toasts: state.toasts.map((t) =>
        id === undefined || t.id === id ? { ...t, open: false } : t,
      ),
    })),
  remove: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

/* ---- Imperative API ----------------------------------------------------- */

let counter = 0;

function show(title: ReactNode, options: ToastOptions = {}) {
  const tone = options.tone ?? "neutral";
  const id = options.id ?? `toast-${++counter}`;
  useToastStore.getState().add({
    id,
    title,
    description: options.description,
    tone,
    duration:
      options.duration ??
      (tone === "loading"
        ? Infinity
        : tone === "danger"
          ? DANGER_DURATION
          : DEFAULT_DURATION),
    action: options.action,
    open: true,
  });
  return id;
}

type ToneOptions = Omit<ToastOptions, "tone">;

type PromiseMessages<T> = {
  loading: ReactNode;
  success: ReactNode | ((data: T) => ReactNode);
  error: ReactNode | ((error: unknown) => ReactNode);
};

export const toast = Object.assign(show, {
  success: (title: ReactNode, options?: ToneOptions) =>
    show(title, { ...options, tone: "success" }),
  error: (title: ReactNode, options?: ToneOptions) =>
    show(title, { ...options, tone: "danger" }),
  loading: (title: ReactNode, options?: ToneOptions) =>
    show(title, { ...options, tone: "loading" }),
  /** 진행 중에는 로딩 토스트를, 끝나면 같은 자리에서 결과로 바꾼다 */
  promise: <T>(
    promise: Promise<T>,
    messages: PromiseMessages<T>,
    options?: ToneOptions,
  ) => {
    const id = show(messages.loading, {
      ...options,
      tone: "loading",
      duration: Infinity,
    });
    promise.then(
      (data) =>
        show(
          typeof messages.success === "function"
            ? messages.success(data)
            : messages.success,
          { ...options, id, tone: "success" },
        ),
      (error: unknown) =>
        show(
          typeof messages.error === "function"
            ? messages.error(error)
            : messages.error,
          { ...options, id, tone: "danger" },
        ),
    );
    return promise;
  },
  dismiss: (id?: string) => useToastStore.getState().dismiss(id),
});
