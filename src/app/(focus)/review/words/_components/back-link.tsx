import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonStyles } from "@/components/ui";
import { useReview } from "@/features/review/review-store";

export function BackLink({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/review"
      aria-label="단어 복습 목록으로"
      onClick={() => useReview.setState({ tab: "words" })}
      className={
        compact
          ? buttonStyles({ variant: "ghost", size: "icon" })
          : buttonStyles()
      }
    >
      {compact ? <ArrowLeft size={20} aria-hidden="true" /> : "단어 복습 목록으로"}
    </Link>
  );
}
