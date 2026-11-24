"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

type Theme = "system" | "light" | "dark";

const options: { value: Theme; label: string }[] = [
  { value: "system", label: "시스템" },
  { value: "light", label: "낮" },
  { value: "dark", label: "밤" },
];

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
  }, [theme]);

  const apply = (next: Theme) => setTheme(next);

  return (
    <div
      role="radiogroup"
      aria-label="화면 테마"
      className="inline-flex rounded-control border border-border bg-surface p-0.5"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={theme === o.value}
          onClick={() => apply(o.value)}
          className={cn(
            "h-8 rounded-[3px] px-3 text-small transition-colors",
            theme === o.value
              ? "bg-primary text-primary-foreground"
              : "text-foreground-muted hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
