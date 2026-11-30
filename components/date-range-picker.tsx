"use client";

import { CalendarIcon, CheckIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RANGE_LABELS, RANGE_PRESETS, type RangePreset } from "@/lib/date-range";
import { formatDate } from "@/lib/format";

export type RangeValue = {
  range: RangePreset;
  from: string | null;
  to: string | null;
};

// Only downloaded when the picker is first opened.
const Calendar = dynamic(() => import("@/components/ui/calendar").then((m) => m.Calendar), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-56" />,
});

// The calendar works with local dates; the URL stores plain yyyy-MM-dd days.
// Converting via year/month/day avoids any timezone shifting.
const toLocalDate = (day: string | null) => {
  if (!day) return undefined;
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const fromLocalDate = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");

function rangeLabel({ range, from, to }: RangeValue) {
  if (range !== "custom" || !from) return RANGE_LABELS[range];
  return `${formatDate(from)} – ${to ? formatDate(to) : "now"}`;
}

export function DateRangePicker({
  value,
  onChange,
}: {
  value: RangeValue;
  onChange: (value: RangeValue) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>();

  const onOpenChange = (next: boolean) => {
    if (next) setDraft({ from: toLocalDate(value.from), to: toLocalDate(value.to) });
    setOpen(next);
  };

  const selectPreset = (range: RangePreset) => {
    onChange({ range, from: null, to: null });
    setOpen(false);
  };

  const applyCustom = () => {
    if (!draft?.from) return;
    onChange({
      range: "custom",
      from: fromLocalDate(draft.from),
      to: fromLocalDate(draft.to ?? draft.from),
    });
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="outline" aria-label={`Date range: ${rangeLabel(value)}`}>
          <CalendarIcon aria-hidden />
          {rangeLabel(value)}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-auto flex-col gap-0 p-0 sm:flex-row">
        <ul className="flex flex-col gap-0.5 border-b p-2 sm:w-40 sm:border-r sm:border-b-0">
          {RANGE_PRESETS.filter((p) => p !== "custom").map((preset) => (
            <li key={preset}>
              <Button
                variant="ghost"
                className="w-full justify-between font-normal"
                aria-pressed={value.range === preset}
                onClick={() => selectPreset(preset)}
              >
                {RANGE_LABELS[preset]}
                {value.range === preset && <CheckIcon aria-hidden />}
              </Button>
            </li>
          ))}
        </ul>
        <div className="p-2">
          <Calendar
            mode="range"
            selected={draft}
            onSelect={setDraft}
            defaultMonth={draft?.from}
            disabled={{ after: new Date() }}
          />
          <div className="flex justify-end border-t pt-2">
            <Button size="sm" onClick={applyCustom} disabled={!draft?.from}>
              Apply custom range
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
