"use client";

import { ApiError } from "@/lib/api-request";
import { useNoteQuery } from "@/app/(main)/notes/_hooks/queries/use-note-query";
import { useNoteTreeQuery } from "@/app/(main)/notes/_hooks/queries/use-note-tree-query";
import {
  Button,
  buttonStyles,
  Skeleton,
  SkeletonText,
  toast,
} from "@/components/ui";
import type { FolderDto } from "@/shared/schemas/folders";
import dynamic from "next/dynamic";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { Suspense, use } from "react";
import { useCompleteNoteReviewMutation } from "../../_hooks/use-complete-note-review-mutation";

const NoteEditor = dynamic(
  () =>
    import("@/app/(main)/notes/_components/editor/note-editor").then(
      (module) => module.NoteEditor,
    ),
  { ssr: false },
);
const noop = () => {};

/** 루트부터 해당 폴더까지의 폴더 이름 목록. */
function getFolderPath(folders: FolderDto[], folderId: string | null) {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const path: string[] = [];
  const visited = new Set<string>();
  let current = folderId ? byId.get(folderId) : undefined;

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    path.unshift(current.name);
    current = current.parentFolderId
      ? byId.get(current.parentFolderId)
      : undefined;
  }

  return path;
}

function NoteReaderSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-2/3" />
      </div>
      <SkeletonText lines={6} />
    </div>
  );
}

function NoteReader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const noteQuery = useNoteQuery(id);
  const treeQuery = useNoteTreeQuery();
  const completeReview = useCompleteNoteReviewMutation();

  if (
    noteQuery.error instanceof ApiError &&
    (noteQuery.error.status === 404 || noteQuery.error.status === 400)
  ) {
    notFound();
  }

  const note = noteQuery.data;
  const folderPath = note
    ? getFolderPath(treeQuery.data?.folders ?? [], note.folderId)
    : [];

  function handleComplete() {
    completeReview.mutate(id, {
      onSuccess: () => router.push("/review"),
      onError: () => toast.error("복습 완료를 저장하지 못했어요"),
    });
  }

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-5 pt-5 pb-8">
      <header className="sticky top-0 z-10 -mx-5 flex items-center justify-between bg-surface px-5 py-3">
        <Link href="/review" className={buttonStyles({ variant: "ghost" })}>
          복습 목록
        </Link>
        <Button
          disabled={!note}
          loading={completeReview.isPending}
          onClick={handleComplete}
        >
          복습 완료
        </Button>
      </header>
      {note ? (
        <>
          <div>
            <p className="mb-2 text-small text-foreground-muted">
              {folderPath.join(" / ") || "내 노트"}
            </p>
            <h1 className="font-display text-h2 font-semibold">
              {note.title || "제목 없음"}
            </h1>
          </div>
          <NoteEditor
            key={note.id}
            content={note.content}
            editing={false}
            onChange={noop}
            onReady={noop}
          />
        </>
      ) : noteQuery.isError ? (
        <div className="flex flex-col items-center gap-3 py-12 text-small text-foreground-muted">
          <p role="alert">노트를 불러오지 못했어요.</p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => noteQuery.refetch()}
          >
            다시 시도
          </Button>
        </div>
      ) : (
        <NoteReaderSkeleton />
      )}
    </article>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="min-h-full bg-surface">
      <Suspense
        fallback={
          <div className="mx-auto max-w-3xl px-5 py-8">
            <NoteReaderSkeleton />
          </div>
        }
      >
        <NoteReader params={params} />
      </Suspense>
    </div>
  );
}
