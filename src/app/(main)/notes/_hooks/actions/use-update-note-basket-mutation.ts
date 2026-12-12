"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateReviewBasket } from "../../../review/_hooks/review-basket-cache";
import { reviewQueryKeys } from "../../../review/_hooks/review-query-keys";
import { updateNoteBasket } from "../../_apis/note.api";
import {
  type NoteData,
  restoreNoteTree,
  setNoteData,
  setNoteTreeData,
  snapshotNoteTree,
} from "../note-cache";
import { noteQueryKeys } from "../note-query-keys";

type UpdateNoteBasketVariables = {
  id: string;
  inBasket: boolean;
};

/** 바구니 토글은 즉시 반영(낙관적 업데이트)하고, 실패하면 이전 상태로 되돌린다. */
export function useUpdateNoteBasketMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, inBasket }: UpdateNoteBasketVariables) =>
      updateNoteBasket(id, { inBasket }),
    onMutate: async ({ id, inBasket }) => {
      const previousTree = await snapshotNoteTree(queryClient);
      await queryClient.cancelQueries({ queryKey: noteQueryKeys.detail(id) });
      const previousNote = queryClient.getQueryData<NoteData>(
        noteQueryKeys.detail(id),
      );

      setNoteTreeData(queryClient, (tree) => ({
        ...tree,
        notes: tree.notes.map((note) =>
          note.id === id ? { ...note, inBasket } : note,
        ),
      }));
      setNoteData(queryClient, id, (note) => ({ ...note, inBasket }));

      const previousBasket = await updateReviewBasket(
        queryClient,
        reviewQueryKeys.noteBasket(),
        [id],
        inBasket,
      );

      return { previousTree, previousNote, previousBasket };
    },
    onError: (_error, { id }, context) => {
      restoreNoteTree(queryClient, context?.previousTree);
      if (context?.previousNote) {
        queryClient.setQueryData(noteQueryKeys.detail(id), context.previousNote);
      }
      queryClient.setQueryData(
        reviewQueryKeys.noteBasket(),
        context?.previousBasket,
      );
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: reviewQueryKeys.noteBasket() }),
  });
}
