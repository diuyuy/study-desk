"use client";

import { Button, Modal } from "@/components/ui";
import type { WordDto } from "@/shared/schemas/words";

type DeleteWordModalProps = {
  word: WordDto | null;
  /** 삭제 요청 중이면 삭제 버튼을 로딩 상태로 둔다 */
  pending?: boolean;
  onClose: () => void;
  onConfirm: (word: WordDto) => void;
};

export function DeleteWordModal({
  word,
  pending = false,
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
          <Button
            variant="danger"
            loading={pending}
            onClick={() => word && onConfirm(word)}
          >
            삭제
          </Button>
        </>
      }
    />
  );
}
