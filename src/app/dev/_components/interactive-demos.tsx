"use client";

import { useState } from "react";
import { Button, Field, Input, Modal, Tag, Textarea } from "@/components/ui";

const tags = ["토익", "비즈니스", "숙어", "IT 기사"];

export function TagFilterDemo() {
  const [selected, setSelected] = useState<string[]>(["숙어"]);

  const toggle = (tag: string) =>
    setSelected((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );

  return (
    <div className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <Tag key={tag} selected={selected.includes(tag)} onClick={() => toggle(tag)}>
          {tag}
        </Tag>
      ))}
    </div>
  );
}

export function ModalDemo() {
  const [addOpen, setAddOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => setAddOpen(true)}>단어 추가</Button>
      <Button variant="secondary" onClick={() => setDeleteOpen(true)}>
        삭제 확인 모달
      </Button>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="단어 추가"
        description="뜻까지만 적어도 바로 복습할 수 있어요."
        footer={
          <>
            <Button variant="ghost" onClick={() => setAddOpen(false)}>
              취소
            </Button>
            <Button onClick={() => setAddOpen(false)}>단어 추가</Button>
          </>
        }
      >
        <form className="flex flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
          <Field htmlFor="modal-term" label="단어 또는 숙어">
            <Input id="modal-term" placeholder="take for granted" autoFocus />
          </Field>
          <Field htmlFor="modal-pron" label="발음" optional>
            <Input id="modal-pron" placeholder="/ˈɡræntɪd/" />
          </Field>
          <Field htmlFor="modal-meaning" label="뜻">
            <Input id="modal-meaning" placeholder="~을 당연하게 여기다" />
          </Field>
          <Field htmlFor="modal-memo" label="필기" optional>
            <Textarea id="modal-memo" rows={3} placeholder="예문이나 헷갈리는 점" />
          </Field>
        </form>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        size="sm"
        title="단어를 삭제할까요?"
        description="‘meticulous’와 필기가 함께 삭제되며 되돌릴 수 없어요."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              취소
            </Button>
            <Button variant="danger" onClick={() => setDeleteOpen(false)}>
              삭제
            </Button>
          </>
        }
      />
    </div>
  );
}
