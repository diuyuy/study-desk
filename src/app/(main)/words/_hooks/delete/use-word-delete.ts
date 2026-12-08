"use client";

import { toast } from "@/components/ui";
import type { WordDto } from "@/shared/schemas/words";
import { useState } from "react";
import { useBulkDeleteWordsMutation } from "./use-bulk-delete-words-mutation";
import { useDeleteWordMutation } from "./use-delete-word-mutation";

export type DeleteWordTarget =
  { kind: "single"; word: WordDto } | { kind: "bulk"; ids: string[] };

type WordDeleteOptions = {
  onSingleDeleted: () => void;
  onBulkDeleted: () => void;
};

function showDeleteError(error: Error) {
  toast.error("단어를 삭제하지 못했어요", { description: error.message });
}

export function useWordDelete({
  onSingleDeleted,
  onBulkDeleted,
}: WordDeleteOptions) {
  const deleteMutation = useDeleteWordMutation();
  const bulkDeleteMutation = useBulkDeleteWordsMutation();
  const [target, setTarget] = useState<DeleteWordTarget | null>(null);

  function requestSingle(word: WordDto) {
    setTarget({ kind: "single", word });
  }

  function requestBulk(ids: string[]) {
    setTarget({ kind: "bulk", ids });
  }

  function cancel() {
    setTarget(null);
  }

  function confirm(target: DeleteWordTarget) {
    if (target.kind === "bulk") {
      bulkDeleteMutation.mutate(
        { ids: target.ids },
        {
          onSuccess: ({ ids }) => {
            cancel();
            onBulkDeleted();
            toast(`단어 ${ids.length}개를 삭제했어요`);
          },
          onError: showDeleteError,
        },
      );
      return;
    }

    const { word } = target;
    deleteMutation.mutate(word.id, {
      onSuccess: () => {
        cancel();
        onSingleDeleted();
        toast("단어를 삭제했어요", { description: word.term });
      },
      onError: showDeleteError,
    });
  }

  return {
    target,
    isPending: deleteMutation.isPending || bulkDeleteMutation.isPending,
    requestSingle,
    requestBulk,
    cancel,
    confirm,
  };
}
