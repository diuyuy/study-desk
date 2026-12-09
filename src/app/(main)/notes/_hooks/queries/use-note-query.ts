"use client";

import { useQuery } from "@tanstack/react-query";
import { getNote } from "../../_apis/note.api";
import { NOTE_STALE_TIME, noteQueryKeys } from "../note-query-keys";

/** id 가 없으면 요청하지 않는다. */
export function useNoteQuery(id: string | null | undefined) {
  return useQuery({
    queryKey: noteQueryKeys.detail(id ?? ""),
    queryFn: () => getNote(id!),
    enabled: !!id,
    staleTime: NOTE_STALE_TIME,
  });
}
