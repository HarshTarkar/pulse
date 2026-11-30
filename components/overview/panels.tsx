import { ArrowRightIcon } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { ReactNode } from "react";
import { StatusBadge, STATUS_COLOR } from "@/components/status-badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  capitalize,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatNumber,
} from "@/lib/format";
import type { Metrics } from "@/lib/types";
import { cn } from "@/lib/utils";
import { WhenVisible } from "./when-visible";

// Recharts is the heaviest dependency, so it is downloaded only after the page
// is interactive, with a same-sized skeleton to avoid layout shift.
const chartFallback = () => <Skeleton className="size-full" />;
const RevenueChart = dynamic(() => import("./revenue-chart"), {
  ssr: false,
  loading: chartFallback,
});
const StatusDonut = dynamic(() => import("./status-donut"), {
  ssr: false,
  loading: chartFallback,
});

function Panel({
  title,
  action,
  className,
  children,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("min-w-0 gap-4 px-4 shadow-xs", className)}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </Card>
  );
}

export function RevenuePanel({ metrics }: { metrics: Metrics }) {
  const { series, range } = metrics;
  return (
    <Panel title="Revenue" className="lg:col-span-2">
      <div className="relative min-h-72 flex-1">
        <div className="absolute inset-0">
          <WhenVisible fallback={chartFallback()}>
            <RevenueChart series={series} bucket={range.bucket} />
          </WhenVisible>
        </div>
      </div>
      {/* The same data as a table, for screen readers. */}
      <table className="sr-only">
        <caption>
          Revenue per {range.bucket} from {formatDate(range.from)} to {formatDate(range.to)}
        </caption>
        <thead>
          <tr>
            <th scope="col">{range.bucket === "week" ? "Week of" : "Day"}</th>
            <th scope="col">Revenue</th>
            <th scope="col">Orders</th>
          </tr>
        </thead>
        <tbody>
          {series.map((p) => (
            <tr key={p.date}>
              <th scope="row">{formatDate(p.date)}</th>
              <td>{formatCurrency(p.revenue)}</td>
              <td>{formatNumber(p.orders)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

export function StatusPanel({ metrics }: { metrics: Metrics }) {
  const total = metrics.kpis.orders.value;
  return (
    <Panel title="Order status">
      <div className="h-40" aria-hidden>
        <WhenVisible fallback={chartFallback()}>
          <StatusDonut data={metrics.byStatus} />
        </WhenVisible>
      </div>
      <ul className="grid grid-cols-1 gap-1.5 text-sm">
        {metrics.byStatus.map(({ status, count }) => (
          <li key={status} className="flex items-center gap-2">
            <span
              className="size-2.5 rounded-sm"
              style={{ background: STATUS_COLOR[status] }}
              aria-hidden
            />
            {capitalize(status)}
            <span className="text-muted-foreground ml-auto tabular-nums">
              {formatNumber(count)} · {total ? Math.round((count / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// Horizontal bars are just labelled divs: readable by everyone, no library.
export function CategoryPanel({ metrics }: { metrics: Metrics }) {
  const max = Math.max(...metrics.byCategory.map((c) => c.revenue), 1);
  return (
    <Panel title="Revenue by category">
      <ul className="flex flex-col gap-3">
        {metrics.byCategory.map(({ category, revenue }) => (
          <li key={category} className="text-sm">
            <div className="mb-1 flex justify-between gap-2">
              <span>{category}</span>
              <span className="text-muted-foreground tabular-nums">
                {formatCompactCurrency(revenue)}
              </span>
            </div>
            <div className="bg-muted h-2 overflow-hidden rounded-r-sm" aria-hidden>
              <div
                className="h-full rounded-r-sm"
                style={{
                  width: `${(revenue / max) * 100}%`,
                  background: "var(--chart-1)",
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function RecentOrdersPanel({ metrics }: { metrics: Metrics }) {
  return (
    <Panel
      title="Recent orders"
      className="lg:col-span-2"
      action={
        <Link
          href="/orders"
          className="text-primary focus-visible:ring-ring flex items-center gap-1 rounded-sm text-sm font-medium outline-none hover:underline focus-visible:ring-2"
        >
          View all orders
          <ArrowRightIcon className="size-3.5" aria-hidden />
        </Link>
      }
    >
      <ul className="divide-y">
        {metrics.recentOrders.map((order) => (
          <li key={order.id} className="flex items-center gap-3 py-2.5 text-sm">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{order.customerName}</p>
              <p className="text-muted-foreground truncate text-xs">
                {order.product} · {formatDate(order.createdAt)}
              </p>
            </div>
            <span className="hidden sm:block">
              <StatusBadge status={order.status} />
            </span>
            <span className="w-20 text-right font-medium tabular-nums">
              {formatCurrency(order.total)}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
