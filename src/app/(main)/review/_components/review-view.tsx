"use client";

import { useReview } from "@/features/review/review-store";
import { ReviewFilter } from "./review-filter";
import { ReviewList } from "./review-list";
import { ReviewSelectionBar } from "./review-selection-bar";
import { ReviewTabs } from "./review-tabs";

/** 복습 페이지의 클라이언트 루트. 탭·조회 조건·선택 상태는 review store 에 둔다. */
export function ReviewView() {
  const isWords = useReview((state) => state.tab === "words");

  return (
    <>
      <ReviewTabs />
      <ReviewFilter />
      <ReviewList />
      {isWords && <ReviewSelectionBar />}
    </>
  );
}
