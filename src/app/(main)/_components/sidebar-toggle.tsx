"use client";

import { Button } from "@/components/ui";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import {
  setSidebarCollapsed,
  useSidebarCollapsed,
} from "./use-sidebar-collapsed";

export function SidebarToggle() {
  const collapsed = useSidebarCollapsed();

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={collapsed ? "사이드바 펼치기" : "사이드바 접기"}
      aria-controls="app-sidebar"
      aria-expanded={!collapsed}
      onClick={() => setSidebarCollapsed(!collapsed)}
    >
      {/* 아이콘은 CSS 로 전환해 하이드레이션 전에도 상태와 맞게 보이도록 한다 */}
      <PanelLeftClose aria-hidden className="size-5 sidebar-collapsed:hidden" />
      <PanelLeftOpen
        aria-hidden
        className="hidden size-5 sidebar-collapsed:block"
      />
    </Button>
  );
}
