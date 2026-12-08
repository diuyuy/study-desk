"use client";

import { Button, Modal } from "@/components/ui";
import type { DeleteWordTarget } from "../_hooks/delete/use-word-delete";

type DeleteWordModalProps = {
  target: DeleteWordTarget | null;
  /** 삭제 요청 중이면 삭제 버튼을 로딩 상태로 둔다 */
  pending?: boolean;
  onClose: () => void;
  onConfirm: (target: DeleteWordTarget) => void;
};

export function DeleteWordModal({
  target,
  pending = false,
  onClose,
  onConfirm,
}: DeleteWordModalProps) {
  const bulk = target?.kind === "bulk";

  return (
    <Modal
      open={target !== null}
      onClose={onClose}
      size="sm"
      title={
        bulk
          ? `단어 ${target.ids.length}개를 삭제할까요?`
          : "단어를 삭제할까요?"
      }
      description={
        target &&
        (target.kind === "bulk" ? (
          <>선택한 단어 {target.ids.length}개와 필기가 함께 삭제돼요.</>
        ) : (
          <>&lsquo;{target.word.term}&rsquo;과 필기가 함께 삭제돼요.</>
        ))
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button
            variant="danger"
            loading={pending}
            onClick={() => target && onConfirm(target)}
          >
            삭제
          </Button>
        </>
      }
    />
  );
}
