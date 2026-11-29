import { request } from "@/lib/api-request";
import type {
  CreateFolderRequestSchema,
  CreateFolderResponseDto,
  DeleteFolderResponseDto,
  MoveFolderRequestDto,
  MoveFolderResponseDto,
  RenameFolderRequestSchema,
  RenameFolderResponseDto,
} from "@/shared/schemas/folders";
import type z from "zod";

const FOLDERS_API_URL = "/api/folders";

// 요청 값은 서버에서 정규화(trim 등)가 적용되기 전의 입력 타입을 사용한다.
export type CreateFolderParams = z.input<typeof CreateFolderRequestSchema>;
export type RenameFolderParams = z.input<typeof RenameFolderRequestSchema>;

export const createFolder = (dto: CreateFolderParams) =>
  request<CreateFolderResponseDto>(FOLDERS_API_URL, {
    method: "POST",
    body: JSON.stringify(dto),
  });

export const renameFolder = (id: string, dto: RenameFolderParams) =>
  request<RenameFolderResponseDto>(`${FOLDERS_API_URL}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });

export const moveFolder = (id: string, dto: MoveFolderRequestDto) =>
  request<MoveFolderResponseDto>(`${FOLDERS_API_URL}/${id}/move`, {
    method: "PATCH",
    body: JSON.stringify(dto),
  });

export const deleteFolder = (id: string) =>
  request<DeleteFolderResponseDto>(`${FOLDERS_API_URL}/${id}`, {
    method: "DELETE",
  });
