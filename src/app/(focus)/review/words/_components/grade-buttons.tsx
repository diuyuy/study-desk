import { Button } from "@/components/ui";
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
          variant={grade === "GOOD" ? "primary" : "secondary"}
          aria-keyshortcuts={String(index + 1)}
          aria-label={`${GRADE_LABELS[grade]}, 다음 권장 복습 ${intervals[grade]} 후`}
          className="h-auto flex-col gap-0.5 py-2"
          onClick={() => onGrade(grade)}
        >
          <span className="flex items-center gap-1.5">
            <kbd className="hidden font-sans text-caption opacity-60 sm:inline">
              {index + 1}
            </kbd>
            {GRADE_LABELS[grade]}
          </span>
          <span className="text-caption opacity-75">{intervals[grade]}</span>
        </Button>
      ))}
    </div>
  );
}
