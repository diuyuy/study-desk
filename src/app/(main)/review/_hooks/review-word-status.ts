import type { BadgeTone } from "@/components/ui";

export type ReviewWordStatus = { label: string; tone: BadgeTone };

/**
 * priority(경과 일수 / 권장 간격)를 사람이 읽기 쉬운 상태로 바꾼다.
 * 복습을 강제하지 않으므로 "밀림"도 경고가 아니라 참고용 표시다.
 */
export function getReviewWordStatus({
  lastReviewedAt,
  priority,
}: {
  lastReviewedAt: string | null;
  priority: number;
}): ReviewWordStatus {
  if (!lastReviewedAt) return { label: "새 단어", tone: "todo" };
  if (priority >= 2) return { label: "많이 밀림", tone: "danger" };
  if (priority >= 1) return { label: "복습할 때", tone: "progress" };
  return { label: "여유 있음", tone: "done" };
}
