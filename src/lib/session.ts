import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "./auth";

/** 서버 컴포넌트용 세션 조회. 한 요청 안에서 여러 번 호출해도 한 번만 조회한다. */
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);
