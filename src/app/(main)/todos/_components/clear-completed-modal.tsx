"use client";

import { Button, Modal } from "@/components/ui";

type ClearCompletedModalProps = {
  open: boolean;
  count: number;
  pending?: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export function ClearCompletedModal({
  open,
  count,
  pending = false,
  onClose,
  onConfirm,
}: ClearCompletedModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="완료 항목을 비울까요?"
      description={<>Complete 컬럼의 할 일 {count}개가 모두 삭제돼요.</>}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button variant="danger" loading={pending} onClick={onConfirm}>
            비우기
          </Button>
        </>
      }
    />
  );
}
