"use client";

import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useQueryStates } from "nuqs";
import { fetchJson } from "@/lib/api";
import { orderParsers, serializeOrderParams } from "@/lib/order-params";
import type { OrdersPage } from "@/lib/types";

export const PAGE_SIZE = 200;

/** Filter + sort state, stored in the URL so any view can be shared as a link. */
export function useOrderFilters() {
  // "replace" so typing in a filter doesn't flood the browser history.
  return useQueryStates(orderParsers, { history: "replace" });
}

export function useOrdersQuery(queryString: string) {
  return useInfiniteQuery({
    // The serialised URL params are the cache key: same link, same data.
    queryKey: ["orders", queryString],
    queryFn: async ({ pageParam, signal }) => {
      const params = new URLSearchParams(queryString);
      params.set("cursor", String(pageParam));
      params.set("limit", String(PAGE_SIZE));
      const page = await fetchJson<OrdersPage>(`/api/orders?${params}`, signal);
      return { ...page, queryString };
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    // Keep showing the old rows (dimmed) while a new filter loads.
    placeholderData: keepPreviousData,
  });
}

export type OrderFilters = ReturnType<typeof useOrderFilters>[0];

export const toQueryString = (filters: OrderFilters) => serializeOrderParams(filters);

export function hasActiveFilters(f: OrderFilters) {
  return f.q !== "" || f.status.length > 0 || f.range !== "all" || f.min !== null || f.max !== null;
}
