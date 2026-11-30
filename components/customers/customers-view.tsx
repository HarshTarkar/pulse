"use client";

import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { Loader2Icon, SearchIcon } from "lucide-react";
import { parseAsString, useQueryStates } from "nuqs";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebouncedInput } from "@/hooks/use-debounced-input";
import { fetchJson } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { CustomersPage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CustomerAvatar } from "./customer-avatar";
import { CustomerSheet } from "./customer-sheet";
import { CustomerGridSkeleton } from "./customers-skeleton";

const parsers = {
  q: parseAsString.withDefault(""),
  customer: parseAsString, // id of the open customer, so it can be linked to
};

export function CustomersView() {
  const [{ q, customer }, setParams] = useQueryStates(parsers, {
    history: "replace",
  });
  const [search, setSearch] = useDebouncedInput(q, (next) => setParams({ q: next }));
  const [lastOpened, setLastOpened] = useState<string | null>(null);

  const query = useInfiniteQuery({
    queryKey: ["customers", q],
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({
        q,
        cursor: String(pageParam),
        limit: "24",
      });
      return fetchJson<CustomersPage>(`/api/customers?${params}`, signal);
    },
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  });

  const customers = query.data?.pages.flatMap((p) => p.rows) ?? [];
  const total = query.data?.pages[0]?.total ?? 0;

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div role="search" className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <SearchIcon
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Search customers by name, email or ID"
            placeholder="Search by name, email or ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-card pl-8"
          />
        </div>
        <p role="status" className="text-muted-foreground text-sm">
          {query.data && `${formatNumber(total)} ${total === 1 ? "customer" : "customers"}`}
        </p>
      </div>

      {query.isPending ? (
        <CustomerGridSkeleton />
      ) : !query.data ? (
        <ErrorState
          title="Couldn't load customers"
          error={query.error!}
          onRetry={() => query.refetch()}
        />
      ) : total === 0 ? (
        <EmptyState
          title="No customers found"
          description={`Nothing matches “${q}”. Check the spelling or try an email address.`}
          actionLabel="Clear search"
          onAction={() => setParams({ q: null })}
        />
      ) : (
        <>
          <ul
            aria-label="Customers, highest lifetime value first"
            aria-busy={query.isPlaceholderData}
            className={cn(
              "grid gap-3 transition-opacity sm:grid-cols-2 xl:grid-cols-3",
              query.isPlaceholderData && "opacity-60",
            )}
          >
            {customers.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  data-last-opened={lastOpened === c.id}
                  onClick={() => {
                    setLastOpened(c.id);
                    setParams({ customer: c.id });
                  }}
                  className="bg-card hover:border-ring/60 focus-visible:ring-ring w-full rounded-xl border p-4 text-left shadow-xs transition-colors outline-none focus-visible:ring-2"
                >
                  <span className="flex items-center gap-3">
                    <CustomerAvatar name={c.name} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{c.name}</span>
                      <span className="text-muted-foreground block truncate text-xs">
                        {c.email}
                      </span>
                    </span>
                  </span>
                  <span className="mt-3 flex items-end justify-between text-sm">
                    <span>
                      <span className="text-muted-foreground block text-xs">Lifetime value</span>
                      <span className="font-semibold">{formatCurrency(c.lifetimeValue)}</span>
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {formatNumber(c.orderCount)} orders
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {query.isFetchNextPageError && (
            <p role="alert" className="text-destructive text-center text-sm">
              Couldn&apos;t load more customers. Try again.
            </p>
          )}
          {query.hasNextPage && (
            <Button
              variant="outline"
              className="self-center"
              onClick={() => query.fetchNextPage()}
              disabled={query.isFetchingNextPage}
            >
              {query.isFetchingNextPage && <Loader2Icon className="animate-spin" aria-hidden />}
              Load more
            </Button>
          )}
        </>
      )}

      <CustomerSheet customerId={customer} onClose={() => setParams({ customer: null })} />
    </div>
  );
}
