"use client";

import { toast } from "@/components/ui";
import type { WordDto } from "@/shared/schemas/words";
import { useState } from "react";
import type { CreateWordParams } from "../../_apis/word.api";
import { useCreateWordMutation } from "./use-create-word-mutation";
import { useUpdateWordMutation } from "./use-update-word-mutation";

type FormState = { isOpen: boolean; word: WordDto | null; session: number };

export function useWordForm() {
  const createMutation = useCreateWordMutation();
  const updateMutation = useUpdateWordMutation();
  const [form, setForm] = useState<FormState>({
    isOpen: false,
    word: null,
    session: 0,
  });

  function open(word: WordDto | null) {
    setForm((current) => ({
      isOpen: true,
      word,
      session: current.session + 1,
    }));
  }

  function close() {
    setForm((current) => ({ ...current, isOpen: false }));
  }

  function submit(input: CreateWordParams) {
    if (form.word) {
      updateMutation.mutate(
        { id: form.word.id, dto: input },
        {
          onSuccess: () => {
            toast.success("단어를 수정했어요");
            close();
          },
          onError: (error) =>
            toast.error("단어를 수정하지 못했어요", {
              description: error.message,
            }),
        },
      );
      return;
    }

    createMutation.mutate(input, {
      onSuccess: (created) => {
        toast.success("단어를 추가했어요", { description: created.term });
        close();
      },
      onError: (error) =>
        toast.error("단어를 추가하지 못했어요", { description: error.message }),
    });
  }

  return {
    ...form,
    isPending: createMutation.isPending || updateMutation.isPending,
    open,
    close,
    submit,
  };
}
