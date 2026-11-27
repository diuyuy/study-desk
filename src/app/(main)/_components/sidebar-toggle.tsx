"use client";

import { Button } from "@/components/ui";
import { PanelLeft } from "lucide-react";
import {
  setSidebarCollapsed,
  useSidebarCollapsed,
} from "../_hooks/use-sidebar-collapsed";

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
      <PanelLeft aria-hidden className="size-5" />
    </Button>
  );
}
