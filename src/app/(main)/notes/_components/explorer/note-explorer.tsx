"use client";

import { FilePlus, FolderPlus, NotebookPen, Search } from "lucide-react";
import { useMemo, useRef } from "react";
import { useDeleteRequest } from "../../_hooks/explorer/use-delete-request";
import { useEntrySelection } from "../../_hooks/explorer/use-entry-selection";
import { useExplorerSearch } from "../../_hooks/explorer/use-explorer-search";
import { useResizableWidth } from "../../_hooks/explorer/use-resizable-width";
import { useSelectionEscape } from "../../_hooks/explorer/use-selection-escape";
import type { MoveRequest } from "../../_lib/drag-drop";
import { noteKey, topLevelSelection } from "../../_lib/entry-selection";
import type { NoteEntry } from "../../_lib/note-tree";
import { DeleteDialog } from "./entry-actions/delete-dialog";
import { ExplorerDndProvider } from "./dnd/explorer-dnd-provider";
import { ExplorerLoadState } from "./chrome/explorer-load-state";
import { ExplorerResizeHandle } from "./chrome/explorer-resize-handle";
import { ExplorerSearchInput } from "./search/explorer-search-input";
import { ExplorerActionButton, SelectionBar } from "./chrome/explorer-toolbar";
import { NoteList } from "./tree/note-list";
import { NoteSearchResults } from "./search/note-search-results";
import { NoteTreeContext } from "./note-tree-context";
import { RootDropZone } from "./dnd/root-drop-zone";
import type {
  DeleteTarget,
  NoteTreeBaseProps,
  NoteTreeExplorerState,
} from "./types";

export type { MoveRequest } from "../../_lib/drag-drop";
export type { DeleteTarget } from "./types";
export type { NoteSelection } from "./types";

export function NoteExplorer({
  reading,
  tree,
  folderPathById,
  status,
  onRetry,
  onMove,
  onDelete,
  ...treeProps
}: NoteTreeBaseProps & {
  reading: boolean;
  tree: NoteEntry[];
  /** 검색 결과에 노트의 폴더 경로를 보여 줄 때 쓴다. */
  folderPathById: ReadonlyMap<string, string[]>;
  /** 트리를 불러오는 중이거나 실패했으면 목록 대신 안내를 보여 준다. */
  status: "pending" | "error" | "success";
  onRetry: () => void;
  onMove: (request: MoveRequest) => void;
  /** 노트나 폴더(하위 항목째)를 지운다. 사용자가 확인 창에서 삭제를 누른 뒤에 호출된다. */
  onDelete: (target: DeleteTarget) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { width, handleProps } = useResizableWidth(containerRef);
  const search = useExplorerSearch();
  const deletion = useDeleteRequest(onDelete);
  const selection = useEntrySelection({
    tree,
    notes: treeProps.notes,
    folderPathById,
    expansion: treeProps.expansion,
    activeKey: treeProps.selectedId ? noteKey(treeProps.selectedId) : null,
  });
  useSelectionEscape(
    containerRef,
    selection.selected.size > 0,
    selection.clear,
  );

  const selectionDrag = useMemo<NoteTreeExplorerState["selectionDrag"]>(
    () =>
      selection.selected.size > 1
        ? {
            kind: "selection",
            selection: topLevelSelection(tree, selection.selected),
            count: selection.selected.size,
          }
        : null,
    [tree, selection.selected],
  );

  function openSearch() {
    // 검색 결과 목록에서는 다중 선택을 지원하지 않으므로 선택을 비운다.
    selection.clear();
    search.open();
  }

  /** 선택한 항목 중 가장 위 항목만 지운다. 하위 항목은 상위 폴더와 함께 지워진다. */
  function requestSelectionDelete(button: HTMLButtonElement | null) {
    if (selection.selected.size === 0) return;
    deletion.request(
      { kind: "selection", ...topLevelSelection(tree, selection.selected) },
      button,
    );
  }

  return (
    <div
      ref={containerRef}
      // 너비는 <html> 의 --explorer-width(없으면 256px)를 따르되, 창이 좁아지면 본문에 360px(DETAIL_MIN_WIDTH)를 남기도록 줄어든다.
      // 저장된 값은 그대로 두므로 창을 다시 넓히면 원래 너비로 돌아온다.
      className={`relative h-full w-full shrink-0 md:block md:w-[min(var(--explorer-width,256px),max(224px,100%-360px))] ${reading ? "hidden" : "block"}`}
    >
      <ExplorerDndProvider notes={treeProps.notes} onMove={onMove}>
        {(activeDrag) => (
          <RootDropZone tree={tree}>
            <h1 className="mb-3 flex items-center gap-2 px-2 font-display text-h3 font-semibold">
              <NotebookPen aria-hidden className="size-5 text-interactive" />
              노트
            </h1>
            {selection.selected.size > 0 ? (
              <SelectionBar
                count={selection.selected.size}
                onDelete={requestSelectionDelete}
                onClear={selection.clear}
              />
            ) : (
              <div className="mb-3 flex items-center gap-1 px-1">
                <ExplorerActionButton
                  icon={FilePlus}
                  label="노트 추가"
                  onClick={() => treeProps.onCreateNote([])}
                />
                <ExplorerActionButton
                  icon={FolderPlus}
                  label="폴더 추가"
                  onClick={() => treeProps.onCreateFolder([])}
                />
                <ExplorerActionButton
                  ref={search.buttonRef}
                  icon={Search}
                  label={search.isOpen ? "검색 닫기" : "노트 검색"}
                  expanded={search.isOpen}
                  controls={search.id}
                  onClick={() =>
                    search.isOpen ? search.close() : openSearch()
                  }
                />
              </div>
            )}
            {search.isOpen && (
              <ExplorerSearchInput
                id={search.id}
                inputRef={search.inputRef}
                query={search.query}
                onQueryChange={search.setQuery}
                onClose={() => search.close({ restoreFocus: true })}
              />
            )}
            <ExplorerLoadState status={status} onRetry={onRetry}>
              {search.searching ? (
                <NoteSearchResults
                  query={search.query}
                  notes={treeProps.notes}
                  folderPathById={folderPathById}
                  selectedId={treeProps.selectedId}
                  onSelect={treeProps.onSelect}
                  onRenameNote={treeProps.onRenameNote}
                  onToggleBasket={treeProps.onToggleBasket}
                  onRequestDelete={deletion.request}
                />
              ) : tree.length ? (
                <NoteTreeContext
                  value={{
                    ...treeProps,
                    onRequestDelete: deletion.request,
                    isEntrySelected: selection.isSelected,
                    onEntryClick: selection.handleItemClick,
                    selectionCount: selection.selected.size,
                    onRequestSelectionDelete: requestSelectionDelete,
                    selectionDrag,
                    selectionDragging: activeDrag?.kind === "selection",
                  }}
                >
                  <NoteList items={tree} path={[]} />
                </NoteTreeContext>
              ) : (
                <p className="px-2 py-2 text-small text-foreground-muted">
                  아직 노트가 없어요.
                </p>
              )}
            </ExplorerLoadState>
          </RootDropZone>
        )}
      </ExplorerDndProvider>
      <ExplorerResizeHandle width={width} handleProps={handleProps} />
      <DeleteDialog
        tree={tree}
        notes={treeProps.notes}
        target={deletion.target}
        onCancel={deletion.cancel}
        onConfirm={deletion.confirm}
      />
    </div>
  );
}
