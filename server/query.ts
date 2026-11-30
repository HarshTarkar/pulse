// Pure query functions over the in-memory orders. No I/O, so they are easy to
// unit test and easy to reason about in an interview.

import type { ResolvedRange } from "@/lib/date-range";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/lib/types";
import type { SortKey } from "@/lib/order-params";

export type OrderQuery = {
  q: string;
  statuses: OrderStatus[];
  range: ResolvedRange;
  min: number | null;
  max: number | null;
  sort: { key: SortKey; desc: boolean };
};

const defaultSearchText = (o: Order) =>
  `${o.id} ${o.customerName} ${o.customerEmail} ${o.product}`.toLowerCase();

export function filterOrders(
  orders: readonly Order[],
  query: Omit<OrderQuery, "sort">,
  searchText: (o: Order) => string = defaultSearchText,
): Order[] {
  const needle = query.q.trim().toLowerCase();
  const statuses = query.statuses.length ? new Set(query.statuses) : null;
  // ISO timestamps compare correctly as strings, so we avoid parsing 100k dates.
  const fromIso = query.range.from === null ? null : new Date(query.range.from).toISOString();
  const toIso = query.range.to === null ? null : new Date(query.range.to).toISOString();

  return orders.filter((o) => {
    if (statuses && !statuses.has(o.status)) return false;
    if (fromIso && o.createdAt < fromIso) return false;
    if (toIso && o.createdAt >= toIso) return false;
    if (query.min !== null && o.total < query.min) return false;
    if (query.max !== null && o.total > query.max) return false;
    if (needle && !searchText(o).includes(needle)) return false;
    return true;
  });
}

const collator = new Intl.Collator("en", { sensitivity: "base" });
const statusRank = Object.fromEntries(ORDER_STATUSES.map((s, i) => [s, i])) as Record<
  OrderStatus,
  number
>;

const comparators: Record<SortKey, (a: Order, b: Order) => number> = {
  createdAt: (a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0),
  id: (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  total: (a, b) => a.total - b.total,
  customerName: (a, b) => collator.compare(a.customerName, b.customerName),
  status: (a, b) => statusRank[a.status] - statusRank[b.status],
};

/** Returns a new sorted array. Ties fall back to newest first, so order is stable. */
export function sortOrders(orders: readonly Order[], sort: OrderQuery["sort"]): Order[] {
  const compare = comparators[sort.key];
  const dir = sort.desc ? -1 : 1;
  return [...orders].sort((a, b) => {
    const result = compare(a, b) * dir;
    return result !== 0 ? result : comparators.createdAt(b, a);
  });
}

/**
 * Offset-based pagination. The cursor is simply the index of the next row.
 * (Keyset pagination would be more robust against inserts, but our data
 * never changes, so offsets keep the API simple.)
 */
export function paginate<T>(rows: readonly T[], cursor: number, limit: number) {
  const page = rows.slice(cursor, cursor + limit);
  const next = cursor + page.length;
  return { rows: page, nextCursor: next < rows.length ? next : null };
}

/**
 * Small LRU cache of filtered + sorted results keyed by the query.
 * Infinite scroll asks for page after page of the *same* query, so every page
 * after the first is just an array slice instead of a 100k-row filter + sort.
 */
export function createQueryCache<V>(maxEntries = 24) {
  const cache = new Map<string, V>();
  return {
    get(key: string, compute: () => V): V {
      const hit = cache.get(key);
      if (hit !== undefined) {
        // Re-insert to mark as most recently used.
        cache.delete(key);
        cache.set(key, hit);
        return hit;
      }
      const value = compute();
      cache.set(key, value);
      if (cache.size > maxEntries) cache.delete(cache.keys().next().value!);
      return value;
    },
    get size() {
      return cache.size;
    },
  };
}
