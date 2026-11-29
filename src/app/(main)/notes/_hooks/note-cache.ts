import type {
  GetNoteResponseDto,
  GetNoteTreeResponseDto,
} from "@/shared/schemas/notes";
import type { QueryClient } from "@tanstack/react-query";
import { noteQueryKeys } from "./note-query-keys";

export type NoteTreeData = GetNoteTreeResponseDto["data"];
export type NoteData = GetNoteResponseDto["data"];

/** 트리 캐시가 있을 때만 갱신한다. */
export const setNoteTreeData = (
  queryClient: QueryClient,
  updater: (tree: NoteTreeData) => NoteTreeData,
) =>
  queryClient.setQueryData<NoteTreeData>(
    noteQueryKeys.tree(),
    (tree) => tree && updater(tree),
  );

/** 노트 상세 캐시가 있을 때만 갱신한다. */
export const setNoteData = (
  queryClient: QueryClient,
  id: string,
  updater: (note: NoteData) => NoteData,
) =>
  queryClient.setQueryData<NoteData>(
    noteQueryKeys.detail(id),
    (note) => note && updater(note),
  );

/** 낙관적 업데이트용: 트리 요청을 멈추고 현재 스냅샷을 돌려준다. */
export const snapshotNoteTree = async (queryClient: QueryClient) => {
  await queryClient.cancelQueries({ queryKey: noteQueryKeys.tree() });
  return queryClient.getQueryData<NoteTreeData>(noteQueryKeys.tree());
};

export const restoreNoteTree = (
  queryClient: QueryClient,
  previousTree: NoteTreeData | undefined,
) => {
  if (previousTree) {
    queryClient.setQueryData(noteQueryKeys.tree(), previousTree);
  }
};
