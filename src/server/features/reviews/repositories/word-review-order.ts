import { wordReviewStates, words } from "@/db/schemas/schemas";
import { asc, desc, type SQL, sql } from "drizzle-orm";

/**
 * 경과 일수 / 권장 간격. 1 이상이면 복습 시기가 지난 것이다.
 * 복습 이력이 없는 새 단어는 "딱 복습할 때"인 1 로 취급한다.
 */
export const wordPriority = sql<number>`coalesce(
  extract(epoch from (now() - ${wordReviewStates.lastReviewedAt})) / 86400
    / greatest(${wordReviewStates.intervalDays}, 1),
  1
)`.mapWith(Number);

/**
 * 복습 추천 순. 복습 화면의 추천 목록과 단어 목록의 정렬이 함께 사용한다.
 * words 에 wordReviewStates 를 LEFT JOIN 한 쿼리에서만 쓸 수 있고,
 * 순서를 고정하려면 마지막 정렬 키로 id 를 덧붙여야 한다.
 */
export const recommendedWordOrder: SQL[] = [
  desc(wordPriority),
  // 우선순위가 같으면 어려운(EF 가 낮은) 단어부터.
  sql`${wordReviewStates.easeFactor} asc nulls last`,
  asc(words.createdAt),
];
