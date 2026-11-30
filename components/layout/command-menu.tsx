"use client";

import { BugIcon, MonitorIcon, MoonIcon, SearchIcon, SunIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { RANGE_LABELS } from "@/lib/date-range";
import { NAV_ITEMS } from "./nav";

const RANGE_SHORTCUTS = ["7d", "30d", "90d", "12m"] as const;

export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { setTheme } = useTheme();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const run = (action: () => void) => {
    setOpen(false);
    action();
  };

  // A full reload so every query starts over with (or without) the flag.
  const toggleFailureDemo = () => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("__fail")) url.searchParams.delete("__fail");
    else url.searchParams.set("__fail", "1");
    window.location.assign(url);
  };

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        aria-keyshortcuts="Control+K Meta+K"
        className="text-muted-foreground w-9 justify-center sm:w-64 sm:justify-start"
      >
        <SearchIcon aria-hidden />
        <span className="sr-only flex-1 text-left font-normal sm:not-sr-only">
          Search or jump to…
        </span>
        <kbd className="bg-muted hidden rounded border px-1.5 font-mono text-[10px] sm:inline">
          Ctrl K
        </kbd>
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Command menu"
        description="Jump to a page or run an action"
      >
        <Command>
          <CommandInput placeholder="Type a command or search…" />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup heading="Pages">
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
                <CommandItem key={href} onSelect={() => run(() => router.push(href))}>
                  <Icon aria-hidden />
                  {label}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Orders by date">
              {RANGE_SHORTCUTS.map((range) => (
                <CommandItem
                  key={range}
                  onSelect={() => run(() => router.push(`/orders?range=${range}`))}
                >
                  <SearchIcon aria-hidden />
                  Orders: {RANGE_LABELS[range].toLowerCase()}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Theme">
              <CommandItem onSelect={() => run(() => setTheme("light"))}>
                <SunIcon aria-hidden />
                Light theme
              </CommandItem>
              <CommandItem onSelect={() => run(() => setTheme("dark"))}>
                <MoonIcon aria-hidden />
                Dark theme
              </CommandItem>
              <CommandItem onSelect={() => run(() => setTheme("system"))}>
                <MonitorIcon aria-hidden />
                System theme
              </CommandItem>
            </CommandGroup>
            <CommandGroup heading="Demo">
              <CommandItem onSelect={() => run(toggleFailureDemo)}>
                <BugIcon aria-hidden />
                Toggle simulated API errors
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
