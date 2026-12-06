import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ReviewWordCardDto } from "@/shared/schemas/reviews";
import {
  calculateSm2,
  getElapsedDays,
  INITIAL_SM2_STATE,
  REVIEW_GRADES,
  type ReviewGrade,
} from "@/shared/utils/sm2";

export const GRADE_LABELS: Record<ReviewGrade, string> = {
  AGAIN: "모름",
  HARD: "어려움",
  GOOD: "알맞음",
  EASY: "쉬움",
};

/**
 * 평가별 색. 옅은 배경과 진한 강조색으로 의미(모름 → 쉬움)를 구분한다.
 * 어려움은 형광펜 노랑이 글자색으로는 대비가 낮아 본문 색을 쓴다.
 */
const GRADE_STYLES: Record<ReviewGrade, string> = {
  AGAIN:
    "border-danger/30 bg-danger-wash text-danger hover:border-danger hover:bg-danger-wash hover:text-danger",
  HARD: "border-mark-strong/50 bg-mark-wash text-foreground hover:border-mark-strong hover:bg-mark-wash hover:text-foreground",
  GOOD: "border-interactive/30 bg-interactive-wash text-interactive hover:border-interactive hover:bg-interactive-wash hover:text-interactive",
  EASY: "border-success/30 bg-success-wash text-success hover:border-success hover:bg-success-wash hover:text-success",
};

/** 권장 간격(일)을 짧은 문구로 표시한다. */
function formatInterval(days: number) {
  if (days < 30) return `${Math.max(1, Math.round(days))}일`;
  if (days < 365) return `${Math.round((days / 30) * 10) / 10}개월`;
  return `${Math.round((days / 365) * 10) / 10}년`;
}

/** 각 평가를 골랐을 때의 다음 권장 간격. 서버와 같은 SM-2 함수로 미리 계산한다. */
function previewIntervals(word: ReviewWordCardDto) {
  const elapsedDays = getElapsedDays(
    word.lastReviewedAt ? new Date(word.lastReviewedAt) : null,
    new Date(),
  );
  const state = word.reviewState ?? INITIAL_SM2_STATE;

  return Object.fromEntries(
    REVIEW_GRADES.map((grade) => [
      grade,
      formatInterval(calculateSm2(state, grade, elapsedDays).intervalDays),
    ]),
  ) as Record<ReviewGrade, string>;
}

/** 카드 뒷면에서 기억 정도를 평가하는 버튼. 숫자키 1~4 로도 고를 수 있다. */
export function GradeButtons({
  word,
  onGrade,
}: {
  word: ReviewWordCardDto;
  onGrade: (grade: ReviewGrade) => void;
}) {
  const intervals = previewIntervals(word);

  return (
    <div
      role="group"
      aria-label="기억한 정도 평가"
      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
    >
      {REVIEW_GRADES.map((grade, index) => (
        <Button
          key={grade}
          variant="ghost"
          aria-keyshortcuts={String(index + 1)}
          aria-label={`${GRADE_LABELS[grade]}, 다음 권장 복습 ${intervals[grade]} 후`}
          className={cn("h-auto flex-col gap-1 border py-2.5", GRADE_STYLES[grade])}
          onClick={() => onGrade(grade)}
        >
          <span className="text-body font-semibold tabular-nums">
            {intervals[grade]}
          </span>
          <span className="text-caption font-normal opacity-80">
            {GRADE_LABELS[grade]}
          </span>
        </Button>
      ))}
    </div>
  );
}
