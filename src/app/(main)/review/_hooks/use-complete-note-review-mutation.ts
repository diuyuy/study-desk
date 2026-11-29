"use client";

import type { GetReviewNotesResponseDto } from "@/shared/schemas/reviews";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setNoteData, setNoteTreeData } from "../../notes/_hooks/note-cache";
import { completeNoteReview } from "../_apis/review.api";
import { reviewQueryKeys } from "./review-query-keys";

type ReviewNotesData = GetReviewNotesResponseDto["data"];

/**
 * 복습 완료 시각을 캐시된 복습 목록·노트 트리·노트 상세에 반영한다.
 * 진행 중인 복습 목록이 바뀌지 않도록 복습 목록은 stale 표시만 하고 즉시 다시 불러오지 않는다.
 */
export function useCompleteNoteReviewMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: completeNoteReview,
    onSuccess: ({ id, lastReviewedAt }) => {
      queryClient.setQueriesData<ReviewNotesData>(
        { queryKey: reviewQueryKeys.notes() },
        (data) =>
          data && {
            ...data,
            items: data.items.map((note) =>
              note.id === id ? { ...note, lastReviewedAt } : note,
            ),
          },
      );
      setNoteTreeData(queryClient, (tree) => ({
        ...tree,
        notes: tree.notes.map((note) =>
          note.id === id ? { ...note, lastReviewedAt } : note,
        ),
      }));
      setNoteData(queryClient, id, (note) => ({ ...note, lastReviewedAt }));

      return queryClient.invalidateQueries({
        queryKey: reviewQueryKeys.notes(),
        refetchType: "none",
      });
    },
  });
}
