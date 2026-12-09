"use client";

import { useState } from "react";
import { isPathPrefix, rebasePath } from "../../_lib/move-entry";

/** 탐색기 폴더의 펼침 상태. 폴더 경로(`JSON.stringify(path)`)를 키로 저장한다. */
export function useFolderExpansion() {
  const [expansion, setExpansion] = useState(() => new Map<string, boolean>());

  function toggle(key: string, open: boolean) {
    setExpansion((previous) => new Map(previous).set(key, open));
  }

  /** 옮기거나 만든 항목이 보이도록 대상 폴더와 그 상위 폴더를 모두 펼친다. */
  function expandPath(target: string[]) {
    setExpansion((previous) => {
      const next = new Map(previous);
      target.forEach((_, index) =>
        next.set(JSON.stringify(target.slice(0, index + 1)), true),
      );
      return next;
    });
  }

  /** 경로가 바뀐 폴더와 그 하위 폴더의 키를 새 경로로 옮긴다. */
  function rebase(from: string[], to: string[]) {
    setExpansion((previous) => {
      const next = new Map<string, boolean>();
      previous.forEach((open, key) => {
        const path = JSON.parse(key) as string[];
        next.set(JSON.stringify(rebasePath(path, from, to)), open);
      });
      return next;
    });
  }

  /** 지워진 폴더와 그 하위 폴더의 펼침 상태를 지운다. */
  function prune(folderPaths: string[][]) {
    setExpansion((previous) => {
      const next = new Map(previous);
      next.forEach((_, key) => {
        const path = JSON.parse(key) as string[];
        if (folderPaths.some((folderPath) => isPathPrefix(folderPath, path))) {
          next.delete(key);
        }
      });
      return next;
    });
  }

  return { expansion, toggle, expandPath, rebase, prune };
}

export type FolderExpansion = ReturnType<typeof useFolderExpansion>;
