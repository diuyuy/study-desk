/** 노트를 `<제목>.md` 파일로 내려받는다. 제목은 문서 맨 위 `# 제목` 으로 넣는다. */
export function downloadMarkdown(title: string, body: string) {
  const name = title.trim() || "제목 없음";
  const markdown = `# ${name}\n\n${body.trim()}\n`;
  const url = URL.createObjectURL(
    new Blob([markdown], { type: "text/markdown;charset=utf-8" }),
  );

  const link = document.createElement("a");
  link.href = url;
  link.download = `${name.replace(/[\\/:*?"<>|]/g, "_")}.md`;
  link.click();

  // 일부 브라우저는 click 직후 revoke 하면 다운로드가 취소된다.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
