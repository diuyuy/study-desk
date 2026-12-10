"use client";

import { toast } from "@/components/ui";
import { useState } from "react";
import { useDeleteCompletedTodosMutation } from "./use-delete-completed-todos-mutation";

/** 완료 항목 비우기 확인 모달의 상태와 일괄 삭제 처리. */
export function useClearCompleted() {
  const clearMutation = useDeleteCompletedTodosMutation();
  const [isOpen, setIsOpen] = useState(false);

  function open() {
    setIsOpen(true);
  }

  function close() {
    setIsOpen(false);
  }

  function confirm() {
    clearMutation.mutate(undefined, {
      onSuccess: ({ deletedCount }) => {
        close();
        toast(`완료 항목 ${deletedCount}개를 비웠어요`);
      },
      onError: (error) =>
        toast.error("완료 항목을 비우지 못했어요", {
          description: error.message,
        }),
    });
  }

  return {
    isOpen,
    isPending: clearMutation.isPending,
    open,
    close,
    confirm,
  };
}
