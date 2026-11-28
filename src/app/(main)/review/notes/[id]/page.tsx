"use client";

import { Suspense, use } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { initialNotes } from "@/app/(main)/notes/mock-notes";
import { Button, buttonStyles } from "@/components/ui";
import { notes } from "@/features/review/review-data";
import { useReview } from "@/features/review/review-store";

const NoteEditor = dynamic(
  () =>
    import("@/app/(main)/notes/_components/note-editor").then(
      (module) => module.NoteEditor,
    ),
  { ssr: false },
);
const noop = () => {};

function NoteReader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const item = notes.find((note) => note.id === id);
  if (!item) notFound();
  return (
    <article className="mx-auto max-w-3xl space-y-6 px-5 py-8">
      <header className="flex items-center justify-between">
        <Link href="/review" className={buttonStyles({ variant: "ghost" })}>
          복습 목록
        </Link>
        <Button
          onClick={() => {
            useReview.getState().markReviewed(id);
            router.push("/review");
          }}
        >
          복습 완료
        </Button>
      </header>
      <div>
        <p className="mb-2 text-small text-foreground-muted">{item.detail}</p>
        <h1 className="font-display text-h2 font-semibold">{item.title}</h1>
      </div>
      <NoteEditor
        content={initialNotes[id].content}
        editing={false}
        onChange={noop}
        onReady={noop}
      />
    </article>
  );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="min-h-full bg-surface">
      <Suspense fallback={<p className="p-5">노트 불러오는 중…</p>}>
        <NoteReader params={params} />
      </Suspense>
    </div>
  );
}
