import { RESPONSE_STATUS } from "@/constants/response-status";
import { words } from "@/db/schemas/schemas";
import { CommonHttpException } from "@/server/common/errors/common-http-exception";
import { DBType } from "@/types/db-type";
import { and, eq } from "drizzle-orm";

export async function validateAccessWordPermission(
  db: DBType,
  userId: string,
  wordId: string,
) {
  const [word] = await db
    .select({ userId: words.userId })
    .from(words)
    .where(and(eq(words.id, wordId), eq(words.userId, userId)));

  if (!word) {
    throw new CommonHttpException(RESPONSE_STATUS.WORD_NOT_FOUND);
  }
}
