"use client";

import { Button, Modal } from "@/components/ui";
import type { Todo } from "./mock-todos";

type DeleteTodoModalProps = {
  todo: Todo | null;
  onClose: () => void;
  onConfirm: (todo: Todo) => void;
};

export function DeleteTodoModal({
  todo,
  onClose,
  onConfirm,
}: DeleteTodoModalProps) {
  return (
    <Modal
      open={todo !== null}
      onClose={onClose}
      size="sm"
      title="할 일을 삭제할까요?"
      description={todo && <>&lsquo;{todo.title}&rsquo;이(가) 삭제돼요.</>}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button variant="danger" onClick={() => todo && onConfirm(todo)}>
            삭제
          </Button>
        </>
      }
    />
  );
}
