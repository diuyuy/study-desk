"use client";

import { Button, toast, Tooltip } from "@/components/ui";
import {
  NodeViewContent,
  NodeViewWrapper,
  type ReactNodeViewProps,
} from "@tiptap/react";
import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const COPIED_DURATION = 1500;

/**
 * 코드 블록 노드 뷰. 오른쪽 위에 내용 복사 버튼을 둔다.
 * 버튼은 보기 모드에서(globals.css 의 .code-copy-button), 코드 블록에 마우스를 올렸거나
 * 버튼에 키보드 포커스가 있을 때만 보인다. 호버가 없는 터치 기기에서는 늘 보인다.
 * 문법 하이라이트는 lowlight 데코레이션이 NodeViewContent(code) 안에 그대로 입힌다.
 */
export function CodeBlockView({ node }: ReactNodeViewProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(node.textContent);
      setCopied(true);
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(
        () => setCopied(false),
        COPIED_DURATION,
      );
    } catch {
      toast.error("코드를 복사하지 못했어요");
    }
  }

  const label = copied ? "복사됨" : "코드 복사";
  const Icon = copied ? Check : Copy;

  return (
    <NodeViewWrapper className="group/code relative">
      <pre>
        <NodeViewContent<"code"> as="code" />
      </pre>
      <div
        contentEditable={false}
        className="code-copy-button absolute top-2 right-2 opacity-0 transition-opacity duration-[120ms] group-hover/code:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <Tooltip content={label}>
          <Button
            variant="ghost"
            aria-label={label}
            // 에디터 포커스·선택을 건드리지 않는다.
            onMouseDown={(event) => event.preventDefault()}
            onClick={copy}
            // ghost 의 hover 배경(surface-sunken)은 코드 블록 배경과 같아서 한 단계 밝힌다.
            className="size-7 p-0 hover:bg-surface"
          >
            <Icon className="size-4" aria-hidden />
          </Button>
        </Tooltip>
      </div>
    </NodeViewWrapper>
  );
}
