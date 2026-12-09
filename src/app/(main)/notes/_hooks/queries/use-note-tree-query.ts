"use client";

import { useQuery } from "@tanstack/react-query";
import { getNoteTree } from "../../_apis/note.api";
import { NOTE_STALE_TIME, noteQueryKeys } from "../note-query-keys";

export function useNoteTreeQuery() {
  return useQuery({
    queryKey: noteQueryKeys.tree(),
    queryFn: getNoteTree,
    staleTime: NOTE_STALE_TIME,
  });
}
