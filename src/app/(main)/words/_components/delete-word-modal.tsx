"use client";

import { Button, Modal } from "@/components/ui";
import type { Word } from "./mock-words";

type DeleteWordModalProps = {
  word: Word | null;
  onClose: () => void;
  onConfirm: (word: Word) => void;
};

export function DeleteWordModal({
  word,
  onClose,
  onConfirm,
}: DeleteWordModalProps) {
  return (
    <Modal
      open={word !== null}
      onClose={onClose}
      size="sm"
      title="단어를 삭제할까요?"
      description={
        word && <>&lsquo;{word.term}&rsquo;과 필기가 함께 삭제돼요.</>
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button variant="danger" onClick={() => word && onConfirm(word)}>
            삭제
          </Button>
        </>
      }
    />
  );
}
