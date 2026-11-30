// Aggregations for the Overview page. Pure functions over the orders array.

import {
  DAY_MS,
  previousRange,
  startOfUtcDay,
  toDayString,
  type ResolvedRange,
} from "@/lib/date-range";
import {
  CATEGORIES,
  ORDER_STATUSES,
  type Category,
  type Customer,
  type Kpi,
  type Metrics,
  type Order,
  type OrderStatus,
  type SeriesPoint,
} from "@/lib/types";

/** Cancelled and refunded orders don't count towards revenue. */
export function countsAsRevenue(o: Order) {
  return o.status !== "cancelled" && o.status !== "refunded";
}

function kpi(value: number, previous: number): Kpi {
  return {
    value,
    previous,
    change: previous === 0 ? null : (value - previous) / previous,
  };
}

type Totals = {
  revenue: number;
  orders: number;
  paidOrders: number;
  newCustomers: number;
};

function totals(
  orders: readonly Order[],
  customers: readonly Customer[],
  fromIso: string,
  toIso: string,
): Totals {
  let revenue = 0;
  let count = 0;
  let paidOrders = 0;
  for (const o of orders) {
    if (o.createdAt < fromIso || o.createdAt >= toIso) continue;
    count++;
    if (countsAsRevenue(o)) {
      revenue += o.total;
      paidOrders++;
    }
  }
  let newCustomers = 0;
  for (const c of customers) {
    if (c.firstOrderAt >= fromIso && c.firstOrderAt < toIso) newCustomers++;
  }
  return { revenue, orders: count, paidOrders, newCustomers };
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const aov = (t: Totals) => (t.paidOrders ? t.revenue / t.paidOrders : 0);

export function computeMetrics(
  orders: readonly Order[], // newest first
  customers: readonly Customer[],
  requested: ResolvedRange,
  now: number = Date.now(),
): Metrics {
  const oldest = orders[orders.length - 1];
  const isAllTime = requested.from === null;
  const from =
    requested.from ?? (oldest ? startOfUtcDay(Date.parse(oldest.createdAt)) : startOfUtcDay(now));
  const to = requested.to ?? startOfUtcDay(now) + DAY_MS;
  const fromIso = new Date(from).toISOString();
  const toIso = new Date(to).toISOString();

  const current = totals(orders, customers, fromIso, toIso);
  // "All time" has nothing to compare against.
  const prev = isAllTime
    ? { revenue: 0, orders: 0, paidOrders: 0, newCustomers: 0 }
    : (() => {
        const p = previousRange({ from, to });
        return totals(
          orders,
          customers,
          new Date(p.from).toISOString(),
          new Date(p.to).toISOString(),
        );
      })();

  // Daily buckets for short ranges, weekly for long ones (keeps charts readable).
  const spanDays = Math.max(1, Math.round((to - from) / DAY_MS));
  const bucket = spanDays <= 92 ? "day" : "week";
  const bucketMs = bucket === "day" ? DAY_MS : 7 * DAY_MS;
  const bucketCount = Math.ceil((to - from) / bucketMs);
  const series: SeriesPoint[] = Array.from({ length: bucketCount }, (_, i) => ({
    date: toDayString(from + i * bucketMs),
    revenue: 0,
    orders: 0,
    paidOrders: 0,
    newCustomers: 0,
  }));

  const byCategory = new Map<Category, { revenue: number; orders: number }>(
    CATEGORIES.map((c) => [c, { revenue: 0, orders: 0 }]),
  );
  const byStatus = new Map<OrderStatus, number>(ORDER_STATUSES.map((s) => [s, 0]));
  const recentOrders: Order[] = [];

  for (const o of orders) {
    if (o.createdAt < fromIso || o.createdAt >= toIso) continue;
    if (recentOrders.length < 6) recentOrders.push(o); // orders are newest-first
    byStatus.set(o.status, byStatus.get(o.status)! + 1);
    const point = series[Math.floor((Date.parse(o.createdAt) - from) / bucketMs)];
    point.orders++;
    if (countsAsRevenue(o)) {
      point.revenue += o.total;
      point.paidOrders++;
      const cat = byCategory.get(o.category)!;
      cat.revenue += o.total;
      cat.orders++;
    }
  }

  for (const c of customers) {
    if (c.firstOrderAt < fromIso || c.firstOrderAt >= toIso) continue;
    series[Math.floor((Date.parse(c.firstOrderAt) - from) / bucketMs)].newCustomers++;
  }

  return {
    range: { from: toDayString(from), to: toDayString(to - DAY_MS), bucket },
    kpis: {
      revenue: kpi(round2(current.revenue), round2(prev.revenue)),
      orders: kpi(current.orders, prev.orders),
      averageOrderValue: kpi(round2(aov(current)), round2(aov(prev))),
      newCustomers: kpi(current.newCustomers, prev.newCustomers),
    },
    series: series.map((p) => ({ ...p, revenue: round2(p.revenue) })),
    byCategory: [...byCategory]
      .map(([category, v]) => ({
        category,
        revenue: round2(v.revenue),
        orders: v.orders,
      }))
      .sort((a, b) => b.revenue - a.revenue),
    byStatus: [...byStatus].map(([status, count]) => ({ status, count })),
    recentOrders,
  };
}
