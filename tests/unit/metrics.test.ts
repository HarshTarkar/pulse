import { describe, expect, it } from "vitest";
import { computeMetrics } from "@/server/metrics";
import type { Customer } from "@/lib/types";
import { order } from "./fixtures";

const now = Date.parse("2026-11-30T12:00:00Z");
const at = (d: string) => `${d}T10:00:00.000Z`;

// Newest first, like the real database.
const orders = [
  order({ createdAt: at("2026-11-30"), total: 100, category: "Books" }),
  order({ createdAt: at("2026-11-29"), total: 50, status: "cancelled" }),
  order({ createdAt: at("2026-11-25"), total: 200, category: "Electronics" }),
  order({ createdAt: at("2026-11-20"), total: 40 }), // previous 7-day period
];
const customers = [
  { id: "C1", firstOrderAt: at("2026-11-25") },
  { id: "C2", firstOrderAt: at("2026-11-10") },
] as Customer[];

const last7 = {
  from: Date.parse("2026-11-24T00:00:00Z"),
  to: Date.parse("2026-12-01T00:00:00Z"),
};

describe("computeMetrics", () => {
  const m = computeMetrics(orders, customers, last7, now);

  it("excludes cancelled orders from revenue but counts them as orders", () => {
    expect(m.kpis.revenue.value).toBe(300);
    expect(m.kpis.orders.value).toBe(3);
    expect(m.kpis.averageOrderValue.value).toBe(150);
  });

  it("compares against the previous period of the same length", () => {
    expect(m.kpis.revenue.previous).toBe(40);
    expect(m.kpis.revenue.change).toBeCloseTo(6.5);
  });

  it("counts customers whose first order is in range", () => {
    expect(m.kpis.newCustomers.value).toBe(1);
    expect(m.kpis.newCustomers.change).toBeNull(); // previous period had 0
  });

  it("fills a daily series, including days with no orders", () => {
    expect(m.range.bucket).toBe("day");
    expect(m.series).toHaveLength(7);
    expect(m.series[0]).toMatchObject({
      date: "2026-11-24",
      revenue: 0,
      orders: 0,
    });
    expect(m.series[1]).toMatchObject({ date: "2026-11-25", newCustomers: 1 });
    expect(m.series[6]).toMatchObject({
      date: "2026-11-30",
      revenue: 100,
      orders: 1,
    });
  });

  it("breaks revenue down by category, largest first", () => {
    expect(m.byCategory[0]).toEqual({
      category: "Electronics",
      revenue: 200,
      orders: 1,
    });
    expect(m.byCategory[1]).toEqual({
      category: "Books",
      revenue: 100,
      orders: 1,
    });
  });

  it("starts 'all time' at the oldest order and has nothing to compare to", () => {
    const all = computeMetrics(orders, customers, { from: null, to: null }, now);
    expect(all.kpis.revenue.change).toBeNull();
    expect(all.range.from).toBe("2026-11-20");
    expect(all.range.to).toBe("2026-11-30");
  });
});
