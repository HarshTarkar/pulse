import { ActivityIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg shadow-sm">
        <ActivityIcon className="size-4.5" aria-hidden />
      </span>
      <span className={cn("text-base font-semibold tracking-tight", compact && "sr-only")}>
        Pulse
      </span>
    </div>
  );
}
