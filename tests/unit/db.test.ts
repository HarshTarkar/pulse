import { describe, expect, it } from "vitest";
import { getDb, ORDER_COUNT } from "@/server/db";

describe("mock database", () => {
  const now = Date.parse("2026-11-30T12:00:00Z");
  const db = getDb(now);

  it("generates 100k orders, newest first, none in the future", () => {
    expect(db.orders).toHaveLength(ORDER_COUNT);
    expect(db.orders[0].createdAt <= new Date(now).toISOString()).toBe(true);
    for (let i = 1; i < db.orders.length; i++) {
      if (db.orders[i - 1].createdAt < db.orders[i].createdAt) {
        throw new Error(`orders out of order at index ${i}`);
      }
    }
  });

  it("reuses the same dataset within a day", () => {
    expect(getDb(now + 60_000)).toBe(db);
  });

  it("gives every customer at least one order", () => {
    expect(db.customers.every((c) => c.orderCount > 0)).toBe(true);
    const total = db.customers.reduce((sum, c) => sum + c.orderCount, 0);
    expect(total).toBe(ORDER_COUNT);
  });

  it("has unique, increasing order ids", () => {
    expect(db.orders[0].id).toBe(`ORD-${100_000 + ORDER_COUNT}`);
    expect(db.orders.at(-1)!.id).toBe("ORD-100001");
  });
});
