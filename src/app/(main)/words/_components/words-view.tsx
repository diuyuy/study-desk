"use client";

import { Button, Pagination, toast } from "@/components/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCreateWordMutation } from "../_hooks/use-create-word-mutation";
import { useDeleteWordMutation } from "../_hooks/use-delete-word-mutation";
import { useUpdateWordBasketMutation } from "../_hooks/use-update-word-basket-mutation";
import { useUpdateWordMutation } from "../_hooks/use-update-word-mutation";
import { useWordFilters } from "../_hooks/use-word-filters";
import { useWordTagsQuery } from "../_hooks/use-word-tags-query";
import { useWordsQuery } from "../_hooks/use-words-query";
import { DeleteWordModal } from "./delete-word-modal";
import type { WordDto } from "@/shared/schemas/words";
import type { CreateWordParams } from "../_apis/word.api";
import { WordDetailModal } from "./word-detail-modal";
import { WordFormModal } from "./word-form-modal";
import { WordList } from "./word-list";
import { WordsEmpty } from "./words-empty";
import { WordsHeader } from "./words-header";
import { WordsSkeleton } from "./words-skeleton";
import { WordsToolbar } from "./words-toolbar";

type FormState = { open: boolean; word: WordDto | null; session: number };

/**
 * 단어 페이지의 클라이언트 루트.
 * 목록·태그는 URL 필터를 기준으로 서버에서 조회하고, CRUD 는 mutation 으로 처리한다.
 */
export function WordsView() {
  const {
    filters,
    isFiltering,
    setQuery,
    toggleTag,
    clearTags,
    setSort,
    setPage,
    clearAll,
  } = useWordFilters();

  const wordsQuery = useWordsQuery(filters);
  const tagsQuery = useWordTagsQuery();
  const createMutation = useCreateWordMutation();
  const updateMutation = useUpdateWordMutation();
  const basketMutation = useUpdateWordBasketMutation();
  const deleteMutation = useDeleteWordMutation();

  const [detailId, setDetailId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({
    open: false,
    word: null,
    session: 0,
  });
  const [deleteTarget, setDeleteTarget] = useState<WordDto | null>(null);
  // 바깥에서 검색어를 비울 때 툴바의 입력 상태도 초기화하기 위한 key
  const [toolbarKey, setToolbarKey] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);

  const data = wordsQuery.data;
  const words = useMemo(() => data?.items ?? [], [data]);
  const allTags = useMemo(
    () => tagsQuery.data?.items.map((tag) => tag.name) ?? [],
    [tagsQuery.data],
  );
  const detailWord = words.find((w) => w.id === detailId) ?? null;

  // 삭제 등으로 현재 페이지가 범위를 벗어나면 마지막 페이지로 보정한다.
  useEffect(() => {
    if (!data || wordsQuery.isPlaceholderData) return;
    const { page, totalPages } = data.pageInfo;
    if (totalPages > 0 && page > totalPages) setPage(totalPages, "replace");
  }, [data, wordsQuery.isPlaceholderData, setPage]);

  const changePage = (page: number) => {
    setPage(page);
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const openForm = (word: WordDto | null) =>
    setForm((f) => ({ open: true, word, session: f.session + 1 }));
  const closeForm = () => setForm((f) => ({ ...f, open: false }));

  const resetFilters = () => {
    clearAll();
    setToolbarKey((k) => k + 1);
  };

  const showError = (title: string) => (error: Error) =>
    toast.error(title, { description: error.message });

  const handleSubmit = (input: CreateWordParams) => {
    const editing = form.word;

    if (editing) {
      updateMutation.mutate(
        { id: editing.id, dto: input },
        {
          onSuccess: () => {
            toast.success("단어를 수정했어요");
            closeForm();
          },
          onError: showError("단어를 수정하지 못했어요"),
        },
      );
      return;
    }

    createMutation.mutate(input, {
      onSuccess: (created) => {
        toast.success("단어를 추가했어요", { description: created.term });
        closeForm();
      },
      onError: showError("단어를 추가하지 못했어요"),
    });
  };

  const setInBasket = (id: string, inBasket: boolean) => {
    basketMutation.mutate(
      { id, inBasket },
      { onError: showError("단어장 바구니를 변경하지 못했어요") },
    );
  };

  const handleDelete = (word: WordDto) => {
    deleteMutation.mutate(word.id, {
      onSuccess: () => {
        setDeleteTarget(null);
        setDetailId(null);
        toast("단어를 삭제했어요", { description: word.term });
      },
      onError: showError("단어를 삭제하지 못했어요"),
    });
  };

  if (wordsQuery.isPending) return <WordsSkeleton />;

  if (wordsQuery.isError) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-foreground-muted">단어를 불러오지 못했어요.</p>
        <Button variant="secondary" onClick={() => wordsQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }

  const { totalCount, matchedCount, pageInfo } = wordsQuery.data;

  return (
    <div ref={topRef} className="flex flex-col gap-6 scroll-mt-6">
      <WordsHeader
        total={totalCount}
        matched={isFiltering ? matchedCount : undefined}
        onCreate={() => openForm(null)}
      />

      {totalCount > 0 && (
        <WordsToolbar
          key={`toolbar-${toolbarKey}`}
          filters={filters}
          allTags={allTags}
          onQueryChange={setQuery}
          onToggleTag={toggleTag}
          onClearTags={clearTags}
          onSortChange={setSort}
        />
      )}

      {totalCount === 0 ? (
        <WordsEmpty kind="no-words" onCreate={() => openForm(null)} />
      ) : matchedCount === 0 ? (
        <WordsEmpty kind="no-results" onReset={resetFilters} />
      ) : (
        <div
          aria-busy={wordsQuery.isPlaceholderData || undefined}
          className={
            wordsQuery.isPlaceholderData
              ? "flex flex-col gap-6 opacity-60 transition-opacity"
              : "flex flex-col gap-6 transition-opacity"
          }
        >
          <WordList
            words={words}
            selectedTags={filters.tags}
            onOpen={setDetailId}
            onToggleTag={toggleTag}
          />
          <Pagination
            aria-label="단어 목록 페이지"
            page={Math.min(pageInfo.page, Math.max(1, pageInfo.totalPages))}
            totalPages={Math.max(1, pageInfo.totalPages)}
            onPageChange={changePage}
          />
        </div>
      )}

      <WordDetailModal
        word={detailWord}
        onClose={() => setDetailId(null)}
        onToggleBasket={setInBasket}
        onEdit={(word) => {
          setDetailId(null);
          openForm(word);
        }}
        onDelete={setDeleteTarget}
      />

      <WordFormModal
        key={`form-${form.session}`}
        open={form.open}
        word={form.word}
        tagSuggestions={allTags}
        pending={createMutation.isPending || updateMutation.isPending}
        onClose={closeForm}
        onSubmit={handleSubmit}
      />

      <DeleteWordModal
        word={deleteTarget}
        pending={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
