"use client";

import { Pie, PieChart, ResponsiveContainer, Sector, Tooltip } from "recharts";
import { STATUS_COLOR } from "@/components/status-badge";
import { capitalize, formatNumber } from "@/lib/format";
import type { Metrics, OrderStatus } from "@/lib/types";

// Fixed order, chosen so neighbouring slices stay distinguishable with
// colour-vision deficiencies.
export const DONUT_ORDER: OrderStatus[] = [
  "delivered",
  "shipped",
  "pending",
  "processing",
  "cancelled",
  "refunded",
];

export default function StatusDonut({ data }: { data: Metrics["byStatus"] }) {
  const slices = DONUT_ORDER.map((status) => ({
    status,
    count: data.find((d) => d.status === status)?.count ?? 0,
    fill: STATUS_COLOR[status],
  })).filter((s) => s.count > 0);

  return (
    <ResponsiveContainer width="100%" height="100%">
      {/* Decorative: the legend next to it lists every value as text. */}
      <PieChart accessibilityLayer={false}>
        <Pie
          data={slices}
          dataKey="count"
          nameKey="status"
          innerRadius="68%"
          outerRadius="100%"
          startAngle={90}
          endAngle={-270}
          stroke="var(--card)"
          strokeWidth={2}
          rootTabIndex={-1}
          isAnimationActive={false}
          shape={(props) => <Sector {...props} />}
        />
        <Tooltip
          content={({ active, payload }) => {
            const slice = payload?.[0]?.payload as (typeof slices)[number] | undefined;
            if (!active || !slice) return null;
            return (
              <div className="bg-popover rounded-lg border px-3 py-2 text-xs shadow-md">
                {capitalize(slice.status)}:{" "}
                <span className="font-semibold">{formatNumber(slice.count)}</span>
              </div>
            );
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
