import { Skeleton } from "@/components/ui";
import type { NoteDto } from "@/shared/schemas/notes";
import type { ComponentProps, ReactNode } from "react";
import { DetailPlaceholder } from "./detail-placeholder";
import { NoteDetail } from "./note-detail";

type DetailProps = Omit<ComponentProps<typeof NoteDetail>, "note">;

/**
 * 상세 영역. 열린 노트가 없으면 `emptyState` 를, 그 밖에는
 * 없는 노트·로딩·에러·노트 상세 중 하나를 보여 준다.
 */
export function NoteDetailPane({
  noteId,
  missing,
  status,
  note,
  emptyState,
  onRetry,
  onClose,
  ...detailProps
}: DetailProps & {
  noteId: string | null;
  /** 목록에 없는 노트(삭제됐거나 잘못된 링크) */
  missing: boolean;
  status: "pending" | "error" | "success";
  note: NoteDto | undefined;
  emptyState: ReactNode;
  onRetry: () => void;
  /** 노트를 닫고 목록으로 돌아간다. */
  onClose: () => void;
}) {
  const { reading } = detailProps;

  if (!noteId) return emptyState;

  if (missing) {
    return (
      <DetailPlaceholder reading={reading}>
        <p role="alert" className="text-small text-foreground-muted">
          노트를 찾을 수 없어요. 삭제되었거나 잘못된 링크예요.{" "}
          <button
            type="button"
            className="text-interactive underline"
            onClick={onClose}
          >
            목록으로
          </button>
        </p>
      </DetailPlaceholder>
    );
  }

  if (status === "pending") {
    return (
      <DetailPlaceholder reading={reading}>
        <div aria-hidden className="flex flex-col gap-4">
          <Skeleton className="h-9 w-1/2" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-6 h-5 w-full" />
          <Skeleton className="h-5 w-11/12" />
          <Skeleton className="h-5 w-3/4" />
        </div>
      </DetailPlaceholder>
    );
  }

  if (status === "error" || !note) {
    return (
      <DetailPlaceholder reading={reading}>
        <p role="alert" className="text-small text-foreground-muted">
          노트를 불러오지 못했어요.{" "}
          <button
            type="button"
            className="text-interactive underline"
            onClick={onRetry}
          >
            다시 시도
          </button>
        </p>
      </DetailPlaceholder>
    );
  }

  return <NoteDetail key={note.id} note={note} {...detailProps} />;
}
