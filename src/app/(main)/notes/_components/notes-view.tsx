"use client";

import { Button, Skeleton, toast } from "@/components/ui";
import { FilePlus, FolderPlus } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { useBatchDeleteMutation } from "../_hooks/use-batch-delete-mutation";
import { useBatchMoveMutation } from "../_hooks/use-batch-move-mutation";
import { useCreateFolderMutation } from "../_hooks/use-create-folder-mutation";
import { useCreateNoteMutation } from "../_hooks/use-create-note-mutation";
import { useDeleteFolderMutation } from "../_hooks/use-delete-folder-mutation";
import { useDeleteNoteMutation } from "../_hooks/use-delete-note-mutation";
import { useMoveFolderMutation } from "../_hooks/use-move-folder-mutation";
import { useMoveNoteMutation } from "../_hooks/use-move-note-mutation";
import { useNoteQuery } from "../_hooks/use-note-query";
import { useNoteTreeQuery } from "../_hooks/use-note-tree-query";
import { useRenameFolderMutation } from "../_hooks/use-rename-folder-mutation";
import { useUpdateNoteBasketMutation } from "../_hooks/use-update-note-basket-mutation";
import { useUpdateNoteMutation } from "../_hooks/use-update-note-mutation";
import {
  folderAt,
  hasChildFolder,
  isPathPrefix,
  movedFolderPath,
  rebasePath,
} from "../_lib/move-entry";
import { buildNoteTree, type NoteEntry } from "../_lib/note-tree";
import { NoteDetail, type NotePatch } from "./note-detail";
import {
  NoteExplorer,
  type DeleteTarget,
  type MoveRequest,
  type NoteSelection,
} from "./note-explorer";

const NOTE_PARAM = "note";

const EMPTY_TREE = { folders: [], notes: [] };

const showError = (title: string) => (error: Error) =>
  toast.error(title, { description: error.message });

export function NotesView() {
  const treeQuery = useNoteTreeQuery();
  const tree = useMemo(
    () => buildNoteTree(treeQuery.data ?? EMPTY_TREE),
    [treeQuery.data],
  );
  // 열린 노트는 `?note=<id>` 로 URL 에 남긴다. 새로 고침·공유·뒤로 가기에도 같은 노트가 열린다.
  const noteId = useSearchParams().get(NOTE_PARAM);
  // 목록에 없는 노트(삭제됐거나 잘못된 링크)는 요청하지 않는다.
  const summary = noteId ? tree.notes[noteId] : undefined;
  const missing = noteId !== null && treeQuery.status === "success" && !summary;
  const noteQuery = useNoteQuery(missing ? null : noteId);
  // 좁은 화면에서는 노트가 열려 있으면 상세 화면을, 아니면 탐색기를 보여 준다.
  const reading = noteId !== null;

  const createNote = useCreateNoteMutation();
  const updateNote = useUpdateNoteMutation();
  const updateNoteBasket = useUpdateNoteBasketMutation();
  const moveNote = useMoveNoteMutation();
  const deleteNote = useDeleteNoteMutation();
  const createFolder = useCreateFolderMutation();
  const renameFolder = useRenameFolderMutation();
  const moveFolder = useMoveFolderMutation();
  const deleteFolder = useDeleteFolderMutation();
  const batchDelete = useBatchDeleteMutation();
  const batchMove = useBatchMoveMutation();

  const [expansion, setExpansion] = useState(() => new Map<string, boolean>());
  /** 바로 이름 변경 입력창을 띄울 새 폴더의 경로 키. 입력창이 뜨면 비운다. */
  const [renameRequest, setRenameRequest] = useState<string | null>(null);
  /** 방금 만든 노트의 id. 상세 화면이 편집 모드로 열리고 제목 입력란에 포커스한다. */
  const [newNoteId, setNewNoteId] = useState<string | null>(null);
  const lastButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  // 노트의 위치(breadcrumb)는 트리에서 계산하므로 이동·이름 변경 시 따로 맞출 필요가 없다.
  const path = summary?.folderId
    ? (tree.folderPathById.get(summary.folderId) ?? [])
    : [];

  /** 폴더 경로에 해당하는 폴더 id. 빈 경로(루트)면 null, 없는 폴더면 undefined. */
  function folderIdAt(folderPath: string[]) {
    return folderPath.length
      ? tree.folderIdByKey.get(JSON.stringify(folderPath))
      : null;
  }

  /** 노트를 열거나(id) 닫는다(null). 브라우저 뒤로 가기로 이전 노트·목록으로 돌아갈 수 있게 기록을 쌓는다. */
  function navigateToNote(id: string | null, { replace = false } = {}) {
    const params = new URLSearchParams(window.location.search);
    if (id) params.set(NOTE_PARAM, id);
    else params.delete(NOTE_PARAM);
    const query = params.toString();
    const url = query ? `?${query}` : window.location.pathname;
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  }

  function toggleFolder(key: string, open: boolean) {
    setExpansion((previous) => new Map(previous).set(key, open));
  }

  function handleSelect(selection: NoteSelection, button: HTMLButtonElement) {
    lastButton.current = button;
    // 탐색기에서 고른 노트는 새 노트로 취급하지 않는다. (다시 열 때 편집 모드로 열리지 않게)
    setNewNoteId(null);
    if (selection.noteId !== noteId) navigateToNote(selection.noteId);
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
  }

  function handleBack() {
    navigateToNote(null);
    requestAnimationFrame(() =>
      lastButton.current?.focus({ preventScroll: true }),
    );
  }

  function handleMove(request: MoveRequest) {
    const { target } = request;
    const targetId = folderIdAt(target);
    if (targetId === undefined) return;

    if (request.kind === "selection") {
      // 선택은 id 로 저장하므로 옮긴 뒤에도 그대로 유지된다.
      const { noteIds, folderIds, folderPaths } = request.selection;
      const moves = folderPaths.map((folderPath) => ({
        from: folderPath,
        to: movedFolderPath(folderPath, target),
      }));
      batchMove.mutate(
        { noteIds, folderIds, targetFolderId: targetId },
        {
          onError: (error) => {
            moves.forEach(({ from, to }) => rebaseExpansion(to, from));
            showError("선택한 항목을 옮기지 못했어요")(error);
          },
        },
      );
      moves.forEach(({ from, to }) => rebaseExpansion(from, to));
      expandPath(target);
      return;
    }

    if (request.kind === "note") {
      moveNote.mutate(
        { id: request.noteId, folderId: targetId },
        { onError: showError("노트를 옮기지 못했어요") },
      );
      expandPath(target);
      return;
    }

    const { folderPath } = request;
    const id = folderIdAt(folderPath);
    if (!id) return;
    const nextPath = movedFolderPath(folderPath, target);
    moveFolder.mutate(
      { id, parentFolderId: targetId },
      {
        onError: (error) => {
          rebaseExpansion(nextPath, folderPath);
          showError("폴더를 옮기지 못했어요")(error);
        },
      },
    );
    rebaseExpansion(folderPath, nextPath);
    expandPath(target);
  }

  /** 펼침 상태는 폴더 경로를 키로 저장하므로 경로가 바뀐 폴더와 그 하위 폴더의 키를 새 경로로 옮긴다. */
  function rebaseExpansion(from: string[], to: string[]) {
    setExpansion((previous) => {
      const next = new Map<string, boolean>();
      previous.forEach((open, key) => {
        const path = JSON.parse(key) as string[];
        next.set(JSON.stringify(rebasePath(path, from, to)), open);
      });
      return next;
    });
  }

  function handleRenameFolder(folderPath: string[], name: string) {
    const id = folderIdAt(folderPath);
    if (!id) return;
    const nextPath = [...folderPath.slice(0, -1), name];
    renameFolder.mutate(
      { id, name },
      {
        onSuccess: () => rebaseExpansion(folderPath, nextPath),
        onError: showError("폴더 이름을 바꾸지 못했어요"),
      },
    );
  }

  /** 노트를 지우거나, 폴더를 하위 폴더·노트째로 지운다. 여러 항목을 고른 경우에는 한 번에 지운다. */
  function handleDelete(target: DeleteTarget) {
    if (target.kind === "selection") {
      const { noteIds, folderIds, folderPaths } = target;
      // 선택은 지워진 항목이 트리에서 사라지면 저절로 비워진다.
      batchDelete.mutate(
        { noteIds, folderIds },
        {
          onSuccess: ({ deletedNoteIds }) => {
            closeIfRemoved(new Set(deletedNoteIds));
            pruneExpansion(folderPaths);
          },
          onError: showError("선택한 항목을 삭제하지 못했어요"),
        },
      );
      return;
    }

    if (target.kind === "note") {
      deleteNote.mutate(target.noteId, {
        onSuccess: ({ id }) => closeIfRemoved(new Set([id])),
        onError: showError("노트를 삭제하지 못했어요"),
      });
      return;
    }

    const { folderPath } = target;
    const id = folderIdAt(folderPath);
    if (!id) return;
    deleteFolder.mutate(id, {
      onSuccess: ({ deletedNoteIds }) => {
        closeIfRemoved(new Set(deletedNoteIds));
        pruneExpansion([folderPath]);
      },
      onError: showError("폴더를 삭제하지 못했어요"),
    });
  }

  /** 지워진 폴더와 그 하위 폴더의 펼침 상태를 지운다. */
  function pruneExpansion(folderPaths: string[][]) {
    setExpansion((previous) => {
      const next = new Map(previous);
      next.forEach((_, key) => {
        const path = JSON.parse(key) as string[];
        if (folderPaths.some((folderPath) => isPathPrefix(folderPath, path))) {
          next.delete(key);
        }
      });
      return next;
    });
  }

  /** 열려 있던 노트가 지워졌으면 선택을 비우고 목록으로 돌아간다. */
  function closeIfRemoved(removed: ReadonlySet<string>) {
    if (noteId && removed.has(noteId)) navigateToNote(null, { replace: true });
  }

  /** 옮긴 항목이 보이도록 대상 폴더와 그 상위 폴더를 모두 펼친다. */
  function expandPath(target: string[]) {
    setExpansion((previous) => {
      const next = new Map(previous);
      target.forEach((_, index) =>
        next.set(JSON.stringify(target.slice(0, index + 1)), true),
      );
      return next;
    });
  }

  /** `target` 폴더(빈 배열이면 루트)에 빈 노트를 만들고 바로 연다. */
  function handleCreateNote(target: string[]) {
    const folderId = folderIdAt(target);
    if (folderId === undefined || createNote.isPending) return;
    createNote.mutate(
      { folderId },
      {
        onSuccess: (note) => {
          setNewNoteId(note.id);
          navigateToNote(note.id);
          // 새 노트가 탐색기에서 보이도록 대상 폴더를 펼친다.
          expandPath(target);
        },
        onError: showError("노트를 만들지 못했어요"),
      },
    );
  }

  /** `target` 폴더(빈 배열이면 루트)에 빈 폴더를 만든다. 폴더는 이름 경로로 구분하므로 겹치지 않는 이름을 붙인다. */
  function handleCreateFolder(target: string[]) {
    const parentFolderId = folderIdAt(target);
    const siblings = target.length
      ? folderAt(tree.entries, target)?.children
      : tree.entries;
    if (parentFolderId === undefined || !siblings || createFolder.isPending) {
      return;
    }
    const name = uniqueFolderName(siblings);
    createFolder.mutate(
      { parentFolderId, name },
      {
        onSuccess: () => {
          // 새 폴더가 탐색기에서 보이도록 대상 폴더를 펼치고, 바로 이름을 고칠 수 있게 한다.
          expandPath(target);
          setRenameRequest(JSON.stringify([...target, name]));
        },
        onError: showError("폴더를 만들지 못했어요"),
      },
    );
  }

  /** 자동 저장에서 호출한다. 실패하면 상세 화면이 저장 상태로 알려 준다. */
  async function saveNote(id: string, patch: Partial<NotePatch>) {
    await updateNote.mutateAsync({ id, dto: patch });
    return undefined;
  }

  function renameNote(id: string, title: string) {
    updateNote.mutate(
      { id, dto: { title } },
      { onError: showError("노트 제목을 바꾸지 못했어요") },
    );
  }

  /** 복습 바구니 담기/빼기. 즉시 반영하고 실패하면 되돌린다. */
  function setInBasket(id: string, inBasket: boolean) {
    updateNoteBasket.mutate(
      { id, inBasket },
      { onError: showError("복습 바구니를 변경하지 못했어요") },
    );
  }

  function renderDetail() {
    if (!noteId) {
      return (
        <section className="hidden h-full min-w-0 flex-1 place-items-center bg-surface md:grid">
          <div className="flex flex-col items-center gap-4">
            <p className="text-small text-foreground-muted">
              노트를 선택하거나 새로 만들어 보세요.
            </p>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                disabled={
                  treeQuery.status !== "success" || createNote.isPending
                }
                onClick={() => handleCreateNote([])}
              >
                <FilePlus aria-hidden className="size-4" />
                노트 추가
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={
                  treeQuery.status !== "success" || createFolder.isPending
                }
                onClick={() => handleCreateFolder([])}
              >
                <FolderPlus aria-hidden className="size-4" />
                폴더 추가
              </Button>
            </div>
          </div>
        </section>
      );
    }

    if (missing) {
      return (
        <DetailPlaceholder reading={reading}>
          <p role="alert" className="text-small text-foreground-muted">
            노트를 찾을 수 없어요. 삭제되었거나 잘못된 링크예요.{" "}
            <button
              type="button"
              className="text-interactive underline"
              onClick={() => navigateToNote(null, { replace: true })}
            >
              목록으로
            </button>
          </p>
        </DetailPlaceholder>
      );
    }

    if (noteQuery.isPending) {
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

    if (noteQuery.isError) {
      return (
        <DetailPlaceholder reading={reading}>
          <p role="alert" className="text-small text-foreground-muted">
            노트를 불러오지 못했어요.{" "}
            <button
              type="button"
              className="text-interactive underline"
              onClick={() => void noteQuery.refetch()}
            >
              다시 시도
            </button>
          </p>
        </DetailPlaceholder>
      );
    }

    const note = noteQuery.data;
    return (
      <NoteDetail
        key={note.id}
        note={note}
        path={path}
        reading={reading}
        titleRef={title}
        isNew={note.id === newNoteId}
        onBack={handleBack}
        onSave={saveNote}
        onToggleBasket={setInBasket}
      />
    );
  }

  return (
    <div className="flex h-full min-h-0">
      <NoteExplorer
        reading={reading}
        tree={tree.entries}
        folderPathById={tree.folderPathById}
        status={treeQuery.status}
        onRetry={() => void treeQuery.refetch()}
        onMove={handleMove}
        onCreateNote={handleCreateNote}
        onCreateFolder={handleCreateFolder}
        onRenameFolder={handleRenameFolder}
        onRenameNote={renameNote}
        onToggleBasket={setInBasket}
        onDelete={handleDelete}
        renameRequest={renameRequest}
        onRenameRequestHandled={() => setRenameRequest(null)}
        notes={tree.notes}
        selectedId={noteId ?? ""}
        expansion={expansion}
        onToggle={toggleFolder}
        onSelect={handleSelect}
      />
      {renderDetail()}
    </div>
  );
}

function DetailPlaceholder({
  reading,
  children,
}: {
  reading: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={`h-full min-w-0 flex-1 overflow-y-auto bg-surface md:block ${reading ? "block" : "hidden"}`}
    >
      <div className="mx-auto max-w-3xl px-5 py-5 md:px-8 md:py-8 lg:px-12">
        {children}
      </div>
    </section>
  );
}

const NEW_FOLDER_NAME = "새 폴더";

/** "새 폴더", "새 폴더 2", "새 폴더 3" … 중 `siblings` 에 아직 없는 첫 이름 */
function uniqueFolderName(siblings: NoteEntry[]) {
  let name = NEW_FOLDER_NAME;
  for (let n = 2; hasChildFolder(siblings, name); n++) {
    name = `${NEW_FOLDER_NAME} ${n}`;
  }
  return name;
}
