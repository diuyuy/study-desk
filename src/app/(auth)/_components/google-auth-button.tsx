"use client";

import Image from "next/image";
import { useState } from "react";
import googleIcon from "@/assets/images/google-icon.svg";
import { Button, toast } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { AFTER_AUTH_PATH } from "./constants";

type GoogleAuthButtonProps = {
  label: string;
  /** 소셜 로그인 실패 시 돌아올 경로 */
  errorCallbackURL: string;
  disabled?: boolean;
  /** 진행 상태를 부모 폼에 알려 다른 입력을 잠글 때 사용 */
  onPendingChange?: (pending: boolean) => void;
};

export function GoogleAuthButton({
  label,
  errorCallbackURL,
  disabled,
  onPendingChange,
}: GoogleAuthButtonProps) {
  const [pending, setPending] = useState(false);

  const updatePending = (next: boolean) => {
    setPending(next);
    onPendingChange?.(next);
  };

  const handleClick = async () => {
    updatePending(true);

    // 성공하면 Google 동의 화면으로 이동하므로, 여기서는 실패한 경우만 처리한다.
    // 신규 사용자는 Google 인증 과정에서 자동으로 가입된다.
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: AFTER_AUTH_PATH,
      errorCallbackURL,
    });

    if (error) {
      toast.error("Google 인증을 시작하지 못했어요.", {
        description: "잠시 후 다시 시도해 주세요.",
      });
      updatePending(false);
    }
  };

  return (
    <Button
      variant="secondary"
      size="lg"
      className="w-full"
      onClick={handleClick}
      loading={pending}
      disabled={disabled}
    >
      {!pending && (
        <Image src={googleIcon} alt="" width={18} height={18} unoptimized />
      )}
      {label}
    </Button>
  );
}
