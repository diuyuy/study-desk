"use client";

import { useState } from "react";
import type { DeleteTarget } from "../../_components/explorer/delete-dialog";

/**
 * 삭제 확인 창의 대상. 취소하면 확인 창을 띄운 항목 버튼으로 포커스를 되돌린다.
 * 사용자가 삭제를 누르면 onDelete 를 호출한다.
 */
export function useDeleteRequest(onDelete: (target: DeleteTarget) => void) {
  const [pending, setPending] = useState<{
    target: DeleteTarget;
    button: HTMLButtonElement | null;
  } | null>(null);

  /** button 은 취소했을 때 포커스를 되돌릴 항목 버튼이다. */
  function request(target: DeleteTarget, button: HTMLButtonElement | null) {
    setPending({ target, button });
  }

  function cancel() {
    const button = pending?.button;
    setPending(null);
    // 확인 창을 띄울 때 포커스가 메뉴에 있었으므로 직접 항목 버튼으로 되돌린다.
    requestAnimationFrame(() => {
      if (button?.isConnected) button.focus();
    });
  }

  function confirm() {
    if (pending) onDelete(pending.target);
    setPending(null);
  }

  return { target: pending?.target ?? null, request, cancel, confirm };
}
