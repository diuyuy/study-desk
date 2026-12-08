"use client";

import { Button, Pagination } from "@/components/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { useWordBasket } from "../_hooks/basket/use-word-basket";
import { useWordDelete } from "../_hooks/delete/use-word-delete";
import { useWordFilters } from "../_hooks/list/use-word-filters";
import { useWordForm } from "../_hooks/form/use-word-form";
import { useWordSelection } from "../_hooks/selection/use-word-selection";
import { useWordSelectionShortcuts } from "../_hooks/selection/use-word-selection-shortcuts";
import { useWordTagsQuery } from "../_hooks/list/use-word-tags-query";
import { useWordsQuery } from "../_hooks/list/use-words-query";
import { DeleteWordModal } from "./delete-word-modal";
import { WordDetailModal } from "./word-detail-modal";
import { WordFormModal } from "./word-form-modal";
import { WordList } from "./word-list";
import { WordSelectionBar } from "./word-selection-bar";
import { WordsEmpty } from "./words-empty";
import { WordsHeader } from "./words-header";
import { WordsSkeleton } from "./words-skeleton";
import { WordsToolbar } from "./words-toolbar";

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

  const [detailId, setDetailId] = useState<string | null>(null);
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

  // 선택은 현재 페이지로 한정한다. 필터·정렬·페이지가 바뀌면 선택을 비운다.
  const pageIds = useMemo(() => words.map((w) => w.id), [words]);
  const selection = useWordSelection({
    pageIds,
    resetKey: JSON.stringify([
      filters.q,
      filters.tags,
      filters.sort,
      filters.page,
    ]),
  });
  // 선택할 단어가 없으면(모두 삭제, 검색 결과 없음 등) 선택 모드도 의미가 없으므로 꺼진 것으로 본다.
  const selecting = selection.active && (data?.matchedCount ?? 0) > 0;
  const form = useWordForm();
  const deletion = useWordDelete({
    onSingleDeleted: () => setDetailId(null),
    onBulkDeleted: selection.exit,
  });
  const basket = useWordBasket({ onBulkUpdated: selection.clear });

  useWordSelectionShortcuts({
    active: selecting,
    modalOpen: form.isOpen || deletion.target !== null || detailWord !== null,
    allSelected: selection.allSelected,
    onExit: selection.exit,
    onSelectAll: selection.toggleAll,
  });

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

  const resetFilters = () => {
    clearAll();
    setToolbarKey((k) => k + 1);
  };

  if (wordsQuery.isPending) return <WordsSkeleton />;

  // 이미 보여줄 데이터가 있으면 백그라운드 refetch 실패로 화면을 갈아엎지 않는다.
  if (!wordsQuery.data) {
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
        onCreate={() => form.open(null)}
        onEnterSelection={
          !selecting && matchedCount > 0 ? selection.enter : undefined
        }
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

      {selecting && (
        <WordSelectionBar
          count={selection.count}
          allSelected={selection.allSelected}
          someSelected={selection.someSelected}
          basketPending={basket.isBulkPending}
          onToggleAll={selection.toggleAll}
          onSetBasket={(inBasket) =>
            basket.setMany(selection.selectedIds, inBasket)
          }
          onDelete={() => deletion.requestBulk(selection.selectedIds)}
          onExit={selection.exit}
        />
      )}

      {totalCount === 0 ? (
        <WordsEmpty kind="no-words" onCreate={() => form.open(null)} />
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
            selectable={selecting}
            isSelected={selection.isSelected}
            onToggleSelect={selection.toggle}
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
        onToggleBasket={basket.setOne}
        onEdit={(word) => {
          setDetailId(null);
          form.open(word);
        }}
        onDelete={deletion.requestSingle}
      />

      <WordFormModal
        key={`form-${form.session}`}
        open={form.isOpen}
        word={form.word}
        tagSuggestions={allTags}
        pending={form.isPending}
        onClose={form.close}
        onSubmit={form.submit}
      />

      <DeleteWordModal
        target={deletion.target}
        pending={deletion.isPending}
        onClose={deletion.cancel}
        onConfirm={deletion.confirm}
      />
    </div>
  );
}
