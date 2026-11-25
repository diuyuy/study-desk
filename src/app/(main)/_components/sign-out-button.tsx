"use client";

import { Button, toast } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignOutButton() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  const handleClick = async () => {
    setPending(true);
    const { error } = await authClient.signOut();

    if (error) {
      setPending(false);
      toast.error("로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.");
      return;
    }

    // 다른 사용자가 같은 브라우저로 로그인했을 때 이전 데이터가 보이지 않도록 캐시를 비운다
    queryClient.clear();
    router.replace("/sign-in");
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="로그아웃"
      title="로그아웃"
      loading={pending}
      onClick={handleClick}
    >
      {!pending && <LogOut aria-hidden className="size-5" />}
    </Button>
  );
}
