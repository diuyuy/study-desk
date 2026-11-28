"use client";

import { Pagination, toast } from "@/components/ui";
import { useMemo, useRef, useState } from "react";
import { useWordFilters } from "../_hooks/use-word-filters";
import {
  collectTags,
  filterAndSortWords,
  paginate,
  WORD_PAGE_SIZE,
} from "../_hooks/word-utils";
import { DeleteWordModal } from "./delete-word-modal";
import { MOCK_WORDS, type Word, type WordInput } from "./mock-words";
import { WordDetailModal } from "./word-detail-modal";
import { WordFormModal } from "./word-form-modal";
import { WordList } from "./word-list";
import { WordsEmpty } from "./words-empty";
import { WordsHeader } from "./words-header";
import { WordsToolbar } from "./words-toolbar";

type FormState = { open: boolean; word: Word | null; session: number };

/**
 * 단어 페이지의 클라이언트 루트.
 * 지금은 mock 배열을 로컬 상태로 들고 CRUD 를 흉내 낸다.
 * API 연동 시 words 상태 → useQuery, 핸들러 → useMutation 으로 바꾼다.
 */
export function WordsView() {
  const [words, setWords] = useState<Word[]>(MOCK_WORDS);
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

  const [detailId, setDetailId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({
    open: false,
    word: null,
    session: 0,
  });
  const [deleteTarget, setDeleteTarget] = useState<Word | null>(null);
  // 바깥에서 검색어를 비울 때 툴바의 입력 상태도 초기화하기 위한 key
  const [toolbarKey, setToolbarKey] = useState(0);

  const allTags = useMemo(() => collectTags(words), [words]);
  const visibleWords = useMemo(
    () => filterAndSortWords(words, filters),
    [words, filters],
  );
  const pagination = paginate(visibleWords, filters.page, WORD_PAGE_SIZE);
  const detailWord = words.find((w) => w.id === detailId) ?? null;
  const topRef = useRef<HTMLDivElement>(null);

  const changePage = (page: number) => {
    setPage(page);
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const openForm = (word: Word | null) =>
    setForm((f) => ({ open: true, word, session: f.session + 1 }));
  const closeForm = () => setForm((f) => ({ ...f, open: false }));

  const resetFilters = () => {
    clearAll();
    setToolbarKey((k) => k + 1);
  };

  const handleSubmit = (input: WordInput) => {
    const now = new Date().toISOString();
    const editing = form.word;

    if (editing) {
      setWords((prev) =>
        prev.map((w) =>
          w.id === editing.id ? { ...w, ...input, updatedAt: now } : w,
        ),
      );
      toast.success("단어를 수정했어요");
    } else {
      const created: Word = {
        ...input,
        id: crypto.randomUUID(),
        inBasket: false,
        createdAt: now,
        updatedAt: now,
        lastReviewedAt: null,
      };
      setWords((prev) => [created, ...prev]);
      toast.success("단어를 추가했어요", { description: created.term });
    }
    closeForm();
  };

  const setInBasket = (id: string, inBasket: boolean) => {
    setWords((prev) =>
      prev.map((word) => (word.id === id ? { ...word, inBasket } : word)),
    );
  };

  const handleDelete = (word: Word) => {
    setWords((prev) => prev.filter((w) => w.id !== word.id));
    setDeleteTarget(null);
    setDetailId(null);
    toast("단어를 삭제했어요", { description: word.term });
  };

  return (
    <div ref={topRef} className="flex flex-col gap-6 scroll-mt-6">
      <WordsHeader
        total={words.length}
        matched={isFiltering ? visibleWords.length : undefined}
        onCreate={() => openForm(null)}
      />

      {words.length > 0 && (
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

      {words.length === 0 ? (
        <WordsEmpty kind="no-words" onCreate={() => openForm(null)} />
      ) : visibleWords.length === 0 ? (
        <WordsEmpty kind="no-results" onReset={resetFilters} />
      ) : (
        <>
          <WordList
            words={pagination.items}
            selectedTags={filters.tags}
            onOpen={setDetailId}
            onToggleTag={toggleTag}
          />
          <Pagination
            aria-label="단어 목록 페이지"
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={changePage}
          />
        </>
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
        onClose={closeForm}
        onSubmit={handleSubmit}
      />

      <DeleteWordModal
        word={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
