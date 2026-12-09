import { Button, Modal } from "@/components/ui";
import { collectContents, folderAt } from "../../_lib/move-entry";
import type { NoteSummaryDto } from "@/shared/schemas/notes";
import { displayTitle, type NoteEntry } from "../../_lib/note-tree";

export type DeleteTarget =
  | { kind: "folder"; folderPath: string[] }
  | { kind: "note"; noteId: string }
  /** 다중 선택. 다른 선택 폴더 안에 든 항목을 뺀 "가장 위" 항목만 담는다. */
  | {
      kind: "selection";
      noteIds: string[];
      folderIds: string[];
      folderPaths: string[][];
    };

/** "노트 2개, 폴더 1개" 처럼 0개인 종류는 빼고 이어 붙인다. */
const countLabel = (noteCount: number, folderCount: number) =>
  [
    folderCount > 0 && `폴더 ${folderCount}개`,
    noteCount > 0 && `노트 ${noteCount}개`,
  ]
    .filter(Boolean)
    .join(", ");

/** 삭제 확인 창. 폴더라면 하위 폴더·노트도 함께 지워진다는 것을 알려 준다. */
export function DeleteDialog({
  tree,
  notes,
  target,
  onCancel,
  onConfirm,
}: {
  tree: NoteEntry[];
  notes: Readonly<Record<string, NoteSummaryDto>>;
  target: DeleteTarget | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const content = (() => {
    if (target?.kind === "note") {
      const note = notes[target.noteId];
      return (
        note && {
          title: "노트를 삭제할까요?",
          description: `'${displayTitle(note)}' 노트가 삭제돼요. 삭제한 뒤에는 되돌릴 수 없어요.`,
        }
      );
    }
    if (target?.kind === "selection") {
      // 선택한 폴더 안의 하위 항목 수를 모은다.
      const inner = target.folderPaths.reduce(
        (acc, folderPath) => {
          const folder = folderAt(tree, folderPath);
          if (!folder) return acc;
          const { noteIds, folderCount } = collectContents(folder.children);
          return {
            noteCount: acc.noteCount + noteIds.length,
            folderCount: acc.folderCount + folderCount,
          };
        },
        { noteCount: 0, folderCount: 0 },
      );
      const innerLabel = countLabel(inner.noteCount, inner.folderCount);
      return {
        title: `${target.noteIds.length + target.folderIds.length}개 항목을 삭제할까요?`,
        description: `선택한 ${countLabel(target.noteIds.length, target.folderIds.length)}가 삭제돼요.${innerLabel ? ` 폴더 안의 ${innerLabel}도 함께 삭제돼요.` : ""} 삭제한 뒤에는 되돌릴 수 없어요.`,
      };
    }
    const folder = target && folderAt(tree, target.folderPath);
    if (!folder) return undefined;
    const { noteIds, folderCount } = collectContents(folder.children);
    const contents = [
      noteIds.length > 0 && `노트 ${noteIds.length}개`,
      folderCount > 0 && `폴더 ${folderCount}개`,
    ].filter(Boolean);
    return {
      title: "폴더를 삭제할까요?",
      description: `'${folder.folder}' 폴더${contents.length ? `와 그 안의 ${contents.join(", ")}가` : "가"} 함께 삭제돼요. 삭제한 뒤에는 되돌릴 수 없어요.`,
    };
  })();

  return (
    <Modal
      open={!!content}
      onClose={onCancel}
      size="sm"
      title={content?.title}
      description={content?.description}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>
            취소
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            삭제
          </Button>
        </>
      }
    />
  );
}
