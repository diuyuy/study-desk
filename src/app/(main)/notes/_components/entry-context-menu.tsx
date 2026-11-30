import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui";
import {
  FilePlus,
  FolderPlus,
  PencilLine,
  ShoppingBasket,
  Trash2,
} from "lucide-react";

/**
 * 폴더·노트 우클릭 메뉴: (폴더만) 노트 추가·폴더 추가, (노트만) 바구니 담기·빼기, 이름 변경, 삭제.
 * 여러 항목을 선택한 채 선택된 항목을 우클릭하면 선택 전체를 지우는 항목만 보여 준다.
 */
export function EntryContextMenu({
  label,
  menuAt,
  onOpenChange,
  onCreateNote,
  onCreateFolder,
  basket,
  onRename,
  onDelete,
  bulkDelete,
}: {
  label: string;
  menuAt: { x: number; y: number } | null;
  onOpenChange: (open: boolean) => void;
  /** 있으면 맨 위에 "노트 추가" 항목을 둔다. */
  onCreateNote?: () => void;
  /** 있으면 맨 위에 "폴더 추가" 항목을 둔다. */
  onCreateFolder?: () => void;
  /** 있으면 "바구니 담기" 또는 "바구니에서 빼기" 항목을 둔다. (노트 전용) */
  basket?: { inBasket: boolean; onToggle: () => void };
  onRename: () => void;
  onDelete: () => void;
  /** 있으면 다른 항목 대신 "N개 삭제" 항목만 둔다. (다중 선택) */
  bulkDelete?: { count: number; onDelete: () => void };
}) {
  return (
    <DropdownMenu open={menuAt !== null} onOpenChange={onOpenChange}>
      {/* 우클릭한 위치에 메뉴를 띄우기 위한 보이지 않는 기준점 */}
      <DropdownMenuTrigger asChild>
        <span
          aria-hidden
          className="pointer-events-none fixed size-0"
          style={menuAt ? { left: menuAt.x, top: menuAt.y } : undefined}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        sideOffset={0}
        aria-labelledby={undefined}
        aria-label={label}
      >
        {bulkDelete ? (
          <DropdownMenuItem variant="danger" onSelect={bulkDelete.onDelete}>
            <Trash2 aria-hidden />
            {bulkDelete.count}개 항목 삭제
          </DropdownMenuItem>
        ) : (
          <>
            {onCreateNote && (
              <DropdownMenuItem onSelect={onCreateNote}>
                <FilePlus aria-hidden />
                노트 추가
              </DropdownMenuItem>
            )}
            {onCreateFolder && (
              <DropdownMenuItem onSelect={onCreateFolder}>
                <FolderPlus aria-hidden />
                폴더 추가
              </DropdownMenuItem>
            )}
            {(onCreateNote || onCreateFolder) && <DropdownMenuSeparator />}
            {basket && (
              <>
                <DropdownMenuItem onSelect={basket.onToggle}>
                  <ShoppingBasket aria-hidden />
                  {basket.inBasket ? "바구니에서 빼기" : "바구니 담기"}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem onSelect={onRename}>
              <PencilLine aria-hidden />
              이름 변경
            </DropdownMenuItem>
            <DropdownMenuItem variant="danger" onSelect={onDelete}>
              <Trash2 aria-hidden />
              삭제
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
