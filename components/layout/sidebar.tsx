"use client";

import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStoredFlag } from "@/hooks/use-stored-flag";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { NavLinks } from "./nav-links";

export function Sidebar() {
  const [collapsed, toggle] = useStoredFlag("pulse:sidebar-collapsed");
  const Icon = collapsed ? PanelLeftOpenIcon : PanelLeftCloseIcon;

  return (
    <aside
      className={cn(
        "bg-sidebar border-sidebar-border sticky top-0 hidden h-dvh shrink-0 flex-col border-r transition-[width] duration-200 md:flex",
        collapsed ? "w-16" : "w-60",
      )}
    >
      <div className={cn("flex h-14 items-center px-4", collapsed && "justify-center px-0")}>
        <Logo compact={collapsed} />
      </div>
      <div className="flex-1 px-2 py-3">
        <NavLinks collapsed={collapsed} />
      </div>
      <div className={cn("border-sidebar-border border-t p-2", collapsed && "flex justify-center")}>
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "default"}
          onClick={toggle}
          aria-expanded={!collapsed}
          className={cn("text-muted-foreground", !collapsed && "w-full justify-start gap-3 px-3")}
        >
          <Icon aria-hidden />
          <span className={cn(collapsed && "sr-only")}>
            {collapsed ? "Expand sidebar" : "Collapse sidebar"}
          </span>
        </Button>
      </div>
    </aside>
  );
}
