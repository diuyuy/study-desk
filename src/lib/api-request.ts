export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const request = async <T extends { data?: unknown }>(
  url: string,
  init?: RequestInit,
): Promise<NonNullable<T["data"]>> => {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      body?.code ?? "UNKNOWN_ERROR",
      body?.message ?? "요청 처리 중 오류가 발생했습니다.",
    );
  }

  return (body as T).data as NonNullable<T["data"]>;
};
