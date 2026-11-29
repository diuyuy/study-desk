"use client";

import { Button, Field, Input, Modal, Textarea } from "@/components/ui";
import { type SyntheticEvent, useId, useState } from "react";
import { COLUMN_META } from "../_lib/todo-utils";
import type { Todo, TodoInput, TodoState } from "../_lib/todo-types";

type TodoFormModalProps = {
  open: boolean;
  /** 있으면 수정, 없으면 생성 */
  todo: Todo | null;
  /** 생성할 때 들어갈 컬럼 */
  state: TodoState;
  pending?: boolean;
  onClose: () => void;
  onSubmit: (input: TodoInput) => void;
};

/**
 * 할 일 생성/수정 겸용 폼.
 * 열 때마다 부모가 key 를 바꿔서 입력값을 초기화한다.
 */
export function TodoFormModal({
  open,
  todo,
  state,
  pending = false,
  onClose,
  onSubmit,
}: TodoFormModalProps) {
  const formId = useId();
  const ids = {
    title: `${formId}-title`,
    description: `${formId}-description`,
  };

  const [title, setTitle] = useState(todo?.title ?? "");
  const [description, setDescription] = useState(todo?.description ?? "");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("할 일을 입력해 주세요.");
      document.getElementById(ids.title)?.focus();
      return;
    }
    onSubmit({
      title: title.trim(),
      description: description.trim() || null,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={todo ? "할 일 수정" : "할 일 추가"}
      description={
        todo ? undefined : (
          <>{COLUMN_META[state].label} 컬럼 맨 아래에 추가돼요.</>
        )
      }
      dismissOnBackdrop={false}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" form={formId} loading={pending}>
            {todo ? "저장" : "추가"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-5"
      >
        <Field htmlFor={ids.title} label="할 일" error={error}>
          <Input
            id={ids.title}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            invalid={!!error}
            aria-describedby={error ? `${ids.title}-message` : undefined}
            placeholder="운영체제 3장 정리"
            autoComplete="off"
            autoFocus
          />
        </Field>

        <Field htmlFor={ids.description} label="메모" optional>
          <Textarea
            id={ids.description}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="세부 내용이나 참고할 점을 적어요."
          />
        </Field>
      </form>
    </Modal>
  );
}
