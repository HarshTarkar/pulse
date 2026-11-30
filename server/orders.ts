import { resolveRange } from "@/lib/date-range";
import { DEFAULT_SORT, loadOrderParams } from "@/lib/order-params";
import type { Order } from "@/lib/types";
import { getDb } from "./db";
import { createQueryCache, filterOrders, sortOrders } from "./query";

const viewCache = createQueryCache<Order[]>();

/**
 * Parses the order filters from a URL and returns the full filtered + sorted
 * result. Shared by the paginated list endpoint and the CSV export, so the
 * export always matches what the table shows.
 */
export function getOrderView(searchParams: URLSearchParams): Order[] {
  const params = loadOrderParams(searchParams);
  const db = getDb();
  const range = resolveRange(params.range, params.from, params.to);

  const key = JSON.stringify([
    db.generatedAt,
    params.q.trim().toLowerCase(),
    [...params.status].sort(),
    range,
    params.min,
    params.max,
    params.sort,
  ]);

  return viewCache.get(key, () => {
    const filtered = filterOrders(
      db.orders,
      {
        q: params.q,
        statuses: params.status,
        range,
        min: params.min,
        max: params.max,
      },
      (o) => db.searchText.get(o)!,
    );
    // The database is already newest-first, so the default sort is free.
    const isDefaultSort =
      params.sort.key === DEFAULT_SORT.key && params.sort.desc === DEFAULT_SORT.desc;
    return isDefaultSort ? filtered : sortOrders(filtered, params.sort);
  });
}
