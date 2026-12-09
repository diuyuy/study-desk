import { Button } from "@/components/ui";
import { FilePlus, FolderPlus } from "lucide-react";

/** 열린 노트가 없을 때 넓은 화면의 상세 영역에 보여 준다. */
export function NotesEmptyState({
  createNoteDisabled,
  createFolderDisabled,
  onCreateNote,
  onCreateFolder,
}: {
  createNoteDisabled: boolean;
  createFolderDisabled: boolean;
  onCreateNote: () => void;
  onCreateFolder: () => void;
}) {
  return (
    <section className="hidden h-full min-w-0 flex-1 place-items-center bg-surface md:grid">
      <div className="flex flex-col items-center gap-4">
        <p className="text-small text-foreground-muted">
          노트를 선택하거나 새로 만들어 보세요.
        </p>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            disabled={createNoteDisabled}
            onClick={onCreateNote}
          >
            <FilePlus aria-hidden className="size-4" />
            노트 추가
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={createFolderDisabled}
            onClick={onCreateFolder}
          >
            <FolderPlus aria-hidden className="size-4" />
            폴더 추가
          </Button>
        </div>
      </div>
    </section>
  );
}
