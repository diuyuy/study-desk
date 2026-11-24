import type { Metadata } from "next";
import { AuthLink, AuthShell } from "../_components/auth-shell";
import { SignUpForm } from "./_components/sign-up-form";

export const metadata: Metadata = {
  title: "회원가입 | Study Desk",
};

export default function SignUpPage() {
  return (
    <AuthShell
      title="새 책상 펼치기"
      description="계정을 만들고 단어, 노트, 할 일을 한곳에 모아 보세요."
      footer={
        <>
          이미 계정이 있나요? <AuthLink href="/sign-in">로그인</AuthLink>
        </>
      }
    >
      <SignUpForm />
    </AuthShell>
  );
}
