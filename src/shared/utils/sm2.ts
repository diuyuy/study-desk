/**
 * SM-2 알고리즘을 기반으로 한 단어 복습 상태 계산.
 * 다음 복습일을 강제하지 않으므로, 권장 시기보다 일찍/늦게 복습하는 경우를 함께 보정한다.
 */

export const REVIEW_GRADES = ["AGAIN", "HARD", "GOOD", "EASY"] as const;
export type ReviewGrade = (typeof REVIEW_GRADES)[number];

export const DEFAULT_EASE_FACTOR = 2.5;
export const MIN_EASE_FACTOR = 1.3;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** SM-2 의 응답 품질(q, 0~5) 매핑. 3 이상이면 기억에 성공한 것으로 본다. */
const GRADE_QUALITY: Record<ReviewGrade, number> = {
  AGAIN: 1,
  HARD: 3,
  GOOD: 4,
  EASY: 5,
};

export type Sm2State = {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
};

export type Sm2Result = Sm2State & {
  /** 이번 복습에서 기억에 실패했는지 여부. */
  lapsed: boolean;
};

/** 복습 이력이 없는 단어의 초기 상태. */
export const INITIAL_SM2_STATE: Sm2State = {
  easeFactor: DEFAULT_EASE_FACTOR,
  intervalDays: 0,
  repetitions: 0,
};

export function getElapsedDays(lastReviewedAt: Date | null, now: Date) {
  if (!lastReviewedAt) return null;
  return Math.max(0, (now.getTime() - lastReviewedAt.getTime()) / MS_PER_DAY);
}

const round = (value: number) => Math.round(value * 100) / 100;

/**
 * 성공한 복습의 다음 간격 계산에 쓸 "실제로 기억을 유지한 기간".
 * - 일찍 복습: 실제 경과 일수만 인정한다. (간격은 줄지 않지만 크게 늘지도 않는다)
 * - 늦게 복습: 초과분의 절반만 인정해 간격이 과하게 커지지 않게 한다.
 */
function getEffectiveDays(intervalDays: number, elapsedDays: number | null) {
  if (elapsedDays === null) return intervalDays;
  if (elapsedDays <= intervalDays) return elapsedDays;
  return intervalDays + (elapsedDays - intervalDays) / 2;
}

/**
 * 현재 상태와 평가로 다음 상태를 계산한다.
 * @param elapsedDays 직전 복습 이후 경과 일수. 첫 복습이면 null.
 */
export function calculateSm2(
  state: Sm2State,
  grade: ReviewGrade,
  elapsedDays: number | null,
): Sm2Result {
  const q = GRADE_QUALITY[grade];
  const easeFactor = round(
    Math.max(
      MIN_EASE_FACTOR,
      state.easeFactor + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02),
    ),
  );

  if (q < 3) {
    return { easeFactor, intervalDays: 1, repetitions: 0, lapsed: true };
  }

  let intervalDays: number;
  if (state.repetitions === 0) {
    intervalDays = 1;
  } else if (state.repetitions === 1) {
    intervalDays = 6;
  } else {
    const effectiveDays = getEffectiveDays(state.intervalDays, elapsedDays);
    intervalDays = Math.max(state.intervalDays, effectiveDays * easeFactor);
  }

  return {
    easeFactor,
    intervalDays: round(intervalDays),
    repetitions: state.repetitions + 1,
    lapsed: false,
  };
}
