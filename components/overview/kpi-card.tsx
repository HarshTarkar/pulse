import { ArrowDownRightIcon, ArrowUpRightIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatChange } from "@/lib/format";
import type { Kpi } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Sparkline } from "./sparkline";

export function KpiCard({
  label,
  kpi,
  format,
  trend,
}: {
  label: string;
  kpi: Kpi;
  format: (value: number) => string;
  trend: number[];
}) {
  const up = (kpi.change ?? 0) >= 0;
  const Arrow = up ? ArrowUpRightIcon : ArrowDownRightIcon;

  return (
    <Card className="gap-2 px-4 shadow-xs">
      <h2 className="text-muted-foreground text-sm font-medium">{label}</h2>
      <div className="flex items-end justify-between gap-3">
        <p className="text-2xl font-semibold tracking-tight">{format(kpi.value)}</p>
        <Sparkline values={trend} />
      </div>
      <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
        {kpi.change === null ? (
          "No earlier period to compare"
        ) : (
          <>
            {/* Arrow and sign carry the direction; colour only reinforces it. */}
            <span
              className={cn(
                "flex items-center font-medium",
                up ? "text-success" : "text-destructive",
              )}
            >
              <Arrow className="size-3.5" aria-hidden />
              {formatChange(kpi.change)}
            </span>
            vs previous period
          </>
        )}
      </p>
    </Card>
  );
}
