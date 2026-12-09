"use client";

import type { Editor } from "@tiptap/react";
import { TableOfContents } from "lucide-react";
import { useState } from "react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  findCurrentHeading,
  scrollToHeading,
  useHeadings,
} from "../../_hooks/editor/use-headings";

const indent: Record<number, string> = { 2: "", 3: "pl-6", 4: "pl-9" };

/** 본문 헤딩 목록을 드롭다운으로 보여주고, 고르면 그 헤딩으로 스크롤한다. */
export function NoteToc({ editor }: { editor: Editor | null }) {
  const headings = useHeadings(editor);
  // 메뉴를 열 때만 현재 위치를 계산하므로 스크롤 이벤트를 구독하지 않는다.
  const [currentPos, setCurrentPos] = useState<number | null>(null);

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open && editor) setCurrentPos(findCurrentHeading(editor, headings));
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          disabled={!editor || headings.length === 0}
          title={headings.length === 0 ? "본문에 제목이 없어요" : "목차"}
        >
          <TableOfContents aria-hidden className="size-4" />
          <span className="hidden sm:inline">목차</span>
          <span className="sr-only sm:hidden">목차</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-72 max-w-[calc(100vw-2rem)]"
      >
        <DropdownMenuLabel>목차</DropdownMenuLabel>
        {headings.map(({ level, text, pos }) => {
          const label = text.trim() || "빈 제목";
          const current = pos === currentPos;
          return (
            <DropdownMenuItem
              key={pos}
              textValue={label}
              aria-current={current ? "location" : undefined}
              onSelect={() => {
                if (!editor) return;
                // 메뉴가 닫히면서 트리거로 포커스를 되돌리는데, 그 focus() 가
                // 같은 스크롤 컨테이너의 부드러운 스크롤을 취소한다.
                // 그래서 닫힘 처리가 끝난 다음 프레임에 스크롤한다.
                requestAnimationFrame(() => scrollToHeading(editor, pos));
              }}
              className={cn(
                indent[level],
                level === 2 ? "font-medium" : "text-foreground-muted",
                !text.trim() && "text-foreground-subtle italic",
                current && "text-interactive",
              )}
            >
              <span className="min-w-0 truncate">{label}</span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
