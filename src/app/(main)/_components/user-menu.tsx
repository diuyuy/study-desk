"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  toast,
} from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";
import type { Theme } from "@/lib/theme-state";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { setTheme, useTheme } from "../_hooks/use-theme";

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: "system", label: "시스템 설정" },
  { value: "light", label: "라이트" },
  { value: "dark", label: "다크" },
];

function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  const signOut = async () => {
    if (pending) return;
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

  return { signOut, pending };
}

export type UserMenuProps = {
  /** 트리거 안에 보여줄 내용 (아바타, 이름 등) */
  children: ReactNode;
  className?: string;
  side?: "top" | "bottom";
  align?: "start" | "center" | "end";
};

/** 사용자 메뉴: 트리거(children) 를 누르면 테마 변경 + 로그아웃 메뉴가 열린다 */
export function UserMenu({
  children,
  className,
  side = "bottom",
  align = "end",
}: UserMenuProps) {
  const theme = useTheme();
  const { signOut, pending } = useSignOut();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="사용자 메뉴"
        title="사용자 메뉴"
        disabled={pending}
        aria-busy={pending || undefined}
        className={cn(
          "flex items-center gap-2 rounded-control p-1 text-left select-none",
          "transition-colors duration-120 ease-paper hover:bg-surface-sunken data-[state=open]:bg-surface-sunken",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
          "disabled:pointer-events-none disabled:opacity-45",
          className,
        )}
      >
        {children}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={side} align={align} className="min-w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>테마</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={theme}
            onValueChange={(value) => setTheme(value as Theme)}
          >
            {THEME_OPTIONS.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>

        {/* TODO: 설정, 프로필 등 추가 메뉴 항목은 여기(테마와 로그아웃 사이)에 넣는다 */}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="danger"
          disabled={pending}
          onSelect={() => void signOut()}
        >
          <LogOut aria-hidden />
          로그아웃
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
