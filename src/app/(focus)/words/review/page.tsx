import { buttonStyles } from "@/components/ui";
import { X } from "lucide-react";
import Link from "next/link";

export default function WordReviewPage() {
  return (
    <>
      <header className="flex h-14 shrink-0 items-center justify-between px-4">
        <h1 className="font-display text-lead font-semibold">단어 복습</h1>
        <Link
          href="/words"
          aria-label="복습 끝내기"
          className={buttonStyles({ variant: "ghost", size: "icon" })}
        >
          <X aria-hidden className="size-5" />
        </Link>
      </header>

      <main className="flex min-h-0 flex-1 items-center justify-center p-4">
        {/* TODO: 플래시카드 */}
      </main>
    </>
  );
}
