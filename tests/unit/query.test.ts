import { describe, expect, it } from "vitest";
import { createQueryCache, filterOrders, paginate, sortOrders } from "@/server/query";
import { order } from "./fixtures";

const noFilters = {
  q: "",
  statuses: [],
  range: { from: null, to: null },
  min: null,
  max: null,
};

describe("filterOrders", () => {
  const a = order({
    customerName: "Grace Hopper",
    status: "pending",
    total: 20,
    createdAt: "2026-10-01T00:00:00.000Z",
  });
  const b = order({
    product: "Yoga Mat",
    status: "shipped",
    total: 80,
    createdAt: "2026-10-15T00:00:00.000Z",
  });
  const c = order({
    status: "delivered",
    total: 300,
    createdAt: "2026-11-20T23:59:59.000Z",
  });
  const all = [a, b, c];

  it("returns everything with no filters", () => {
    expect(filterOrders(all, noFilters)).toEqual(all);
  });

  it("searches case-insensitively across id, customer and product", () => {
    expect(filterOrders(all, { ...noFilters, q: "grace" })).toEqual([a]);
    expect(filterOrders(all, { ...noFilters, q: "YOGA" })).toEqual([b]);
    expect(filterOrders(all, { ...noFilters, q: c.id.toLowerCase() })).toEqual([c]);
  });

  it("filters by several statuses", () => {
    expect(filterOrders(all, { ...noFilters, statuses: ["pending", "delivered"] })).toEqual([a, c]);
  });

  it("filters by a half-open date range", () => {
    const range = {
      from: Date.parse("2026-10-15T00:00:00Z"),
      to: Date.parse("2026-11-20T23:59:59Z"),
    };
    expect(filterOrders(all, { ...noFilters, range })).toEqual([b]);
  });

  it("filters by an inclusive amount range", () => {
    expect(filterOrders(all, { ...noFilters, min: 80, max: 300 })).toEqual([b, c]);
  });
});

describe("sortOrders", () => {
  const x = order({
    customerName: "bob",
    total: 50,
    status: "shipped",
    createdAt: "2026-01-02T00:00:00.000Z",
  });
  const y = order({
    customerName: "Alice",
    total: 50,
    status: "pending",
    createdAt: "2026-01-03T00:00:00.000Z",
  });
  const z = order({
    customerName: "carol",
    total: 10,
    status: "refunded",
    createdAt: "2026-01-01T00:00:00.000Z",
  });

  it("sorts names case-insensitively", () => {
    const names = sortOrders([x, y, z], {
      key: "customerName",
      desc: false,
    }).map((o) => o.customerName);
    expect(names).toEqual(["Alice", "bob", "carol"]);
  });

  it("breaks ties newest first", () => {
    expect(sortOrders([x, y, z], { key: "total", desc: true })).toEqual([y, x, z]);
  });

  it("sorts statuses by lifecycle, not alphabetically", () => {
    expect(sortOrders([z, x, y], { key: "status", desc: false })).toEqual([y, x, z]);
  });

  it("does not mutate the input", () => {
    const input = [x, y, z];
    sortOrders(input, { key: "total", desc: false });
    expect(input).toEqual([x, y, z]);
  });
});

describe("paginate", () => {
  const rows = Array.from({ length: 5 }, (_, i) => i);

  it("returns a cursor to the next page", () => {
    expect(paginate(rows, 0, 2)).toEqual({ rows: [0, 1], nextCursor: 2 });
    expect(paginate(rows, 2, 2)).toEqual({ rows: [2, 3], nextCursor: 4 });
  });

  it("returns a null cursor on the last page", () => {
    expect(paginate(rows, 4, 2)).toEqual({ rows: [4], nextCursor: null });
    expect(paginate(rows, 0, 10).nextCursor).toBeNull();
  });
});

describe("createQueryCache", () => {
  it("computes once per key and evicts the least recently used", () => {
    const cache = createQueryCache<number>(2);
    let calls = 0;
    const compute = () => ++calls;
    cache.get("a", compute);
    cache.get("b", compute);
    cache.get("a", compute); // hit, now most recent
    cache.get("c", compute); // evicts "b"
    expect(calls).toBe(3);
    cache.get("b", compute);
    expect(calls).toBe(4);
    expect(cache.size).toBe(2);
  });
});
