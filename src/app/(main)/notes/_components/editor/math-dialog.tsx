"use client";

import katex from "katex";
import { useId, useState, type FormEvent } from "react";
import { Button, Field, Modal, Textarea } from "@/components/ui";
import type { MathKind } from "./editor-toolbar";

export type MathTarget = {
  kind: MathKind;
  latex: string;
  /** 있으면 기존 수식 수정, 없으면 새로 삽입 */
  pos?: number;
};

function MathForm({
  formId,
  target,
  onSubmit,
}: {
  formId: string;
  target: MathTarget;
  onSubmit: (latex: string) => void;
}) {
  const [latex, setLatex] = useState(target.latex);
  const inputId = `${formId}-latex`;
  const preview = latex.trim()
    ? katex.renderToString(latex, {
        throwOnError: false,
        displayMode: target.kind === "block",
      })
    : "";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(latex.trim());
  }

  return (
    <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field
        htmlFor={inputId}
        label="LaTeX"
        hint="예: \frac{a}{b}, x^2, \sqrt{x}, \lim_{h \to 0}"
      >
        <Textarea
          id={inputId}
          aria-describedby={`${inputId}-message`}
          value={latex}
          rows={3}
          autoFocus
          spellCheck={false}
          className="font-mono text-small"
          onChange={(event) => setLatex(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
      </Field>
      <div
        aria-label="미리보기"
        className="grid min-h-16 place-items-center overflow-x-auto rounded-control border border-border bg-background px-3 py-4"
      >
        {preview ? (
          <div dangerouslySetInnerHTML={{ __html: preview }} />
        ) : (
          <span className="text-small text-foreground-subtle">
            수식을 입력하면 미리보기가 보여요.
          </span>
        )}
      </div>
    </form>
  );
}

export function MathDialog({
  target,
  onClose,
  onSubmit,
  onDelete,
}: {
  target: MathTarget | null;
  onClose: () => void;
  onSubmit: (latex: string) => void;
  onDelete: () => void;
}) {
  const formId = useId();
  const editing = target?.pos !== undefined;
  const label = target?.kind === "block" ? "블록 수식" : "인라인 수식";

  return (
    <Modal
      open={target !== null}
      onClose={onClose}
      title={`${label} ${editing ? "수정" : "삽입"}`}
      footer={
        <>
          {editing && (
            <Button
              variant="ghost"
              className="me-auto text-danger"
              onClick={onDelete}
            >
              삭제
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" form={formId}>
            {editing ? "저장" : "삽입"}
          </Button>
        </>
      }
    >
      {target && (
        <MathForm
          key={`${target.kind}-${target.pos ?? "new"}-${target.latex}`}
          formId={formId}
          target={target}
          onSubmit={onSubmit}
        />
      )}
    </Modal>
  );
}
