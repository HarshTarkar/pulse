"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatNumber,
  formatShortDate,
} from "@/lib/format";
import type { SeriesPoint } from "@/lib/types";

const TICK = { fill: "var(--muted-foreground)", fontSize: 12 };

export default function RevenueChart({
  series,
  bucket,
}: {
  series: SeriesPoint[];
  bucket: "day" | "week";
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={series}
        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        title="Revenue over time. Use the left and right arrow keys to read values."
      >
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis
          dataKey="date"
          tickFormatter={formatShortDate}
          tick={TICK}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={32}
        />
        <YAxis
          tickFormatter={formatCompactCurrency}
          tick={TICK}
          tickLine={false}
          axisLine={false}
          width={56}
        />
        <Tooltip
          cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
          content={({ active, payload }) => {
            const point = payload?.[0]?.payload as SeriesPoint | undefined;
            if (!active || !point) return null;
            return (
              <div className="bg-popover rounded-lg border px-3 py-2 text-xs shadow-md">
                <p className="text-muted-foreground">
                  {bucket === "week" && "Week of "}
                  {formatDate(point.date)}
                </p>
                <p className="mt-1 text-sm font-semibold">{formatCurrency(point.revenue)}</p>
                <p className="text-muted-foreground">{formatNumber(point.orders)} orders</p>
              </div>
            );
          }}
        />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke="var(--chart-1)"
          strokeWidth={2}
          fill="url(#revenue-fill)"
          activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
