import { request } from "@/lib/api-request";
import type {
  BatchDeleteEntriesRequestDto,
  BatchDeleteEntriesResponseDto,
  BatchMoveEntriesRequestDto,
  BatchMoveEntriesResponseDto,
  CreateNoteRequestSchema,
  CreateNoteResponseDto,
  DeleteNoteResponseDto,
  GetNoteResponseDto,
  GetNoteTreeResponseDto,
  MoveNoteRequestDto,
  MoveNoteResponseDto,
  UpdateNoteBasketRequestDto,
  UpdateNoteBasketResponseDto,
  UpdateNoteRequestSchema,
  UpdateNoteResponseDto,
} from "@/shared/schemas/notes";
import type z from "zod";

const NOTES_API_URL = "/api/notes";

// 요청 값은 서버에서 기본값/정규화가 적용되기 전의 입력 타입을 사용한다.
export type CreateNoteParams = z.input<typeof CreateNoteRequestSchema>;
export type UpdateNoteParams = z.input<typeof UpdateNoteRequestSchema>;

export const getNoteTree = () =>
  request<GetNoteTreeResponseDto>(`${NOTES_API_URL}/tree`);

export const getNote = (id: string) =>
  request<GetNoteResponseDto>(`${NOTES_API_URL}/${id}`);

export const createNote = (dto: CreateNoteParams) =>
  request<CreateNoteResponseDto>(NOTES_API_URL, {
    method: "POST",
    body: JSON.stringify(dto),
  });

export const updateNote = (id: string, dto: UpdateNoteParams) =>
  request<UpdateNoteResponseDto>(`${NOTES_API_URL}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });

export const updateNoteBasket = (id: string, dto: UpdateNoteBasketRequestDto) =>
  request<UpdateNoteBasketResponseDto>(`${NOTES_API_URL}/${id}/basket`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });

export const moveNote = (id: string, dto: MoveNoteRequestDto) =>
  request<MoveNoteResponseDto>(`${NOTES_API_URL}/${id}/move`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });

export const deleteNote = (id: string) =>
  request<DeleteNoteResponseDto>(`${NOTES_API_URL}/${id}`, {
    method: "DELETE",
  });

export const batchMoveEntries = (dto: BatchMoveEntriesRequestDto) =>
  request<BatchMoveEntriesResponseDto>(`${NOTES_API_URL}/batch/move`, {
    method: "POST",
    body: JSON.stringify(dto),
  });

export const batchDeleteEntries = (dto: BatchDeleteEntriesRequestDto) =>
  request<BatchDeleteEntriesResponseDto>(`${NOTES_API_URL}/batch/delete`, {
    method: "POST",
    body: JSON.stringify(dto),
  });
