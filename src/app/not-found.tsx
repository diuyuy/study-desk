import { FileQuestionMark, House, NotebookPen } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/ui";
import { StatusScreen } from "./_components/status-screen";

export const metadata: Metadata = {
  title: "페이지를 찾을 수 없어요 | Study Desk",
};

/** 없는 URL, 또는 notFound() 호출 시 보여주는 404 화면 */
export default function NotFound() {
  return (
    <StatusScreen
      code="404"
      icon={FileQuestionMark}
      title="페이지를 찾을 수 없어요"
      description={
        <p>
          주소가 잘못되었거나, 삭제되었거나, 이동된 페이지예요.
        </p>
      }
      actions={
        <>
          <Link href="/" className={buttonStyles({ variant: "secondary" })}>
            <House className="size-4" aria-hidden />
            홈으로
          </Link>
          <Link href="/notes" className={buttonStyles()}>
            <NotebookPen className="size-4" aria-hidden />
            노트로 이동
          </Link>
        </>
      }
    />
  );
}
