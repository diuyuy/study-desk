import type { Metadata } from "next";
import { AuthLink, AuthShell } from "../_components/auth-shell";
import { SignInForm } from "./_components/sign-in-form";

export const metadata: Metadata = {
  title: "로그인 | Study Desk",
};

export default function SignInPage() {
  return (
    <AuthShell
      title="다시 책상 앞으로"
      description="계정에 로그인하고 공부를 이어가세요."
      footer={
        <>
          아직 계정이 없나요? <AuthLink href="/sign-up">회원가입</AuthLink>
        </>
      }
    >
      <SignInForm />
    </AuthShell>
  );
}
