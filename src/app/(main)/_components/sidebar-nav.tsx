"use client";

import { Tooltip } from "@/components/ui";
import { cn } from "@/lib/cn";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebarCollapsed } from "../_hooks/use-sidebar-collapsed";
import { isNavActive, NAV_ITEMS } from "./nav-items";

export function SidebarNav() {
  const pathname = usePathname();
  const collapsed = useSidebarCollapsed();

  return (
    <nav aria-label="주요 메뉴" className="flex-1 overflow-y-auto px-3 py-2">
      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isNavActive(pathname, href);
          const link = (
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              // 접힘 상태에서는 라벨이 sr-only 라 툴팁과 같은 이름을 aria-label 로 줘서
              // aria-describedby 로 두 번 읽히지 않게 한다.
              aria-label={collapsed ? label : undefined}
              className={cn(
                "flex h-10 items-center gap-3 rounded-control px-3 text-small font-medium",
                "transition-colors duration-120 ease-paper",
                "sidebar-collapsed:justify-center sidebar-collapsed:px-0",
                active
                  ? "bg-interactive-wash text-interactive"
                  : "text-foreground-muted hover:bg-surface-sunken hover:text-foreground",
              )}
            >
              <Icon aria-hidden className="size-5 shrink-0" />
              <span className="truncate sidebar-collapsed:sr-only">
                {label}
              </span>
            </Link>
          );
          return (
            <li key={href}>
              {collapsed ? (
                <Tooltip content={label} side="right">
                  {link}
                </Tooltip>
              ) : (
                link
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
