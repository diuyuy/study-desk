"use client";

import { Button, Field, Input, Modal, Textarea } from "@/components/ui";
import { SyntheticEvent, useId, useState } from "react";
import type { WordDto } from "@/shared/schemas/words";
import type { CreateWordParams } from "../_apis/word.api";
import { TagInput } from "./tag-input";

type WordFormModalProps = {
  open: boolean;
  /** 있으면 수정, 없으면 생성 */
  word: WordDto | null;
  tagSuggestions: string[];
  /** 저장 요청 중이면 제출 버튼을 로딩 상태로 둔다 */
  pending?: boolean;
  onClose: () => void;
  onSubmit: (input: CreateWordParams) => void;
};

type Errors = Partial<Record<"term" | "meaning", string>>;

/**
 * 단어 생성/수정 겸용 폼.
 * 열 때마다 부모가 key 를 바꿔서 입력값을 초기화한다.
 */
export function WordFormModal({
  open,
  word,
  tagSuggestions,
  pending = false,
  onClose,
  onSubmit,
}: WordFormModalProps) {
  const formId = useId();
  const ids = {
    term: `${formId}-term`,
    pronunciation: `${formId}-pronunciation`,
    meaning: `${formId}-meaning`,
    tags: `${formId}-tags`,
    note: `${formId}-note`,
  };

  const [term, setTerm] = useState(word?.term ?? "");
  const [pronunciation, setPronunciation] = useState(word?.pronunciation ?? "");
  const [meaning, setMeaning] = useState(word?.meaning ?? "");
  const [tags, setTags] = useState<string[]>(word?.tags ?? []);
  const [note, setNote] = useState(word?.note ?? "");
  const [errors, setErrors] = useState<Errors>({});

  const handleSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const next: Errors = {};
    if (!term.trim()) next.term = "단어를 입력해 주세요.";
    if (!meaning.trim()) next.meaning = "뜻을 입력해 주세요.";
    setErrors(next);
    if (Object.keys(next).length > 0) {
      document.getElementById(next.term ? ids.term : ids.meaning)?.focus();
      return;
    }

    onSubmit({
      term: term.trim(),
      pronunciation: pronunciation.trim() || null,
      meaning: meaning.trim(),
      note: note.trim() || null,
      tags,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={word ? "단어 수정" : "단어 추가"}
      dismissOnBackdrop={false}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" form={formId} loading={pending}>
            {word ? "저장" : "추가"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-5"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field htmlFor={ids.term} label="단어 (숙어)" error={errors.term}>
            <Input
              id={ids.term}
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              invalid={!!errors.term}
              aria-describedby={errors.term ? `${ids.term}-message` : undefined}
              placeholder="serendipity"
              autoComplete="off"
              autoFocus
            />
          </Field>
          <Field htmlFor={ids.pronunciation} label="발음" optional>
            <Input
              id={ids.pronunciation}
              value={pronunciation}
              onChange={(e) => setPronunciation(e.target.value)}
              placeholder="/ˌserənˈdɪpəti/"
              autoComplete="off"
            />
          </Field>
        </div>

        <Field htmlFor={ids.meaning} label="뜻" error={errors.meaning}>
          <Textarea
            id={ids.meaning}
            rows={2}
            value={meaning}
            onChange={(e) => setMeaning(e.target.value)}
            invalid={!!errors.meaning}
            aria-describedby={
              errors.meaning ? `${ids.meaning}-message` : undefined
            }
            placeholder="뜻밖의 행운"
          />
        </Field>

        <Field
          htmlFor={ids.tags}
          label="태그"
          optional
          hint="Enter 나 쉼표로 추가해요."
        >
          <TagInput
            id={ids.tags}
            value={tags}
            onChange={setTags}
            suggestions={tagSuggestions}
            placeholder="TOEIC, 숙어 …"
            aria-describedby={`${ids.tags}-message`}
          />
        </Field>

        <Field htmlFor={ids.note} label="필기" optional>
          <Textarea
            id={ids.note}
            rows={5}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="예문, 어원, 헷갈리는 표현 등을 자유롭게 적어요."
          />
        </Field>
      </form>
    </Modal>
  );
}
