"use client";

import { Badge, Button, Modal } from "@/components/ui";
import { Pencil, ShoppingBasket, Trash2 } from "lucide-react";
import { formatDate } from "../_hooks/word-utils";
import type { WordDto } from "@/shared/schemas/words";

type WordDetailModalProps = {
  word: WordDto | null;
  onClose: () => void;
  onToggleBasket: (id: string, inBasket: boolean) => void;
  onEdit: (word: WordDto) => void;
  onDelete: (word: WordDto) => void;
};

export function WordDetailModal({
  word,
  onClose,
  onToggleBasket,
  onEdit,
  onDelete,
}: WordDetailModalProps) {
  return (
    <Modal
      open={word !== null}
      onClose={onClose}
      size="lg"
      title={word?.term}
      description={word?.pronunciation ?? undefined}
      footer={
        word && (
          <>
            <Button
              variant="ghost"
              onClick={() => onDelete(word)}
              className="text-danger hover:bg-danger-wash hover:text-danger sm:mr-auto"
            >
              <Trash2 aria-hidden className="size-4" />
              삭제
            </Button>
            <Button
              variant="ghost"
              className="max-sm:order-last"
              onClick={() => onToggleBasket(word.id, !word.inBasket)}
            >
              <ShoppingBasket
                aria-hidden
                className={`size-4 ${word.inBasket ? "fill-current text-interactive" : ""}`}
              />
              {word.inBasket ? "바구니에서 빼기" : "바구니 담기"}
            </Button>
            <Button variant="secondary" onClick={() => onEdit(word)}>
              <Pencil aria-hidden className="size-4" />
              수정
            </Button>
          </>
        )
      }
    >
      {word && (
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-1.5">
            <h3 className="text-caption font-medium text-foreground-subtle">
              뜻
            </h3>
            <p className="text-lead">{word.meaning}</p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h3 className="text-caption font-medium text-foreground-subtle">
              필기
            </h3>
            {word.note ? (
              <p className="rounded-card bg-surface-sunken px-4 py-3 text-body whitespace-pre-wrap">
                {word.note}
              </p>
            ) : (
              <p className="text-small text-foreground-subtle">
                작성한 필기가 없어요.
              </p>
            )}
          </section>

          {word.tags.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="text-caption font-medium text-foreground-subtle">
                태그
              </h3>
              <ul className="flex flex-wrap gap-1.5">
                {word.tags.map((tag) => (
                  <li key={tag}>
                    <Badge>#{tag}</Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t border-border pt-4 text-caption">
            <dt className="text-foreground-subtle">추가</dt>
            <dd className="text-foreground-muted">
              {formatDate(word.createdAt)}
            </dd>
            <dt className="text-foreground-subtle">수정</dt>
            <dd className="text-foreground-muted">
              {formatDate(word.updatedAt)}
            </dd>
            <dt className="text-foreground-subtle">마지막 복습</dt>
            <dd className="text-foreground-muted">
              {word.lastReviewedAt
                ? formatDate(word.lastReviewedAt)
                : "아직 복습하지 않았어요"}
            </dd>
          </dl>
        </div>
      )}
    </Modal>
  );
}
