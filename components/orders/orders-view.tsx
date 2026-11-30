"use client";

import { DownloadIcon, Loader2Icon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { toQueryString, useOrderFilters, useOrdersQuery } from "@/hooks/use-orders";
import { withDemoFlags } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import type { Order } from "@/lib/types";
import { cn } from "@/lib/utils";
import { OrderFiltersBar } from "./order-filters";
import { OrderSheet } from "./order-sheet";
import { OrdersGrid } from "./orders-grid";
import { TableSkeleton } from "./orders-skeleton";

export function OrdersView() {
  const [filters, setFilters] = useOrderFilters();
  const queryString = toQueryString(filters);
  const query = useOrdersQuery(queryString);
  const [selected, setSelected] = useState<Order | null>(null);

  const { data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query;
  const rows = useMemo(() => data?.pages.flatMap((p) => p.rows) ?? [], [data]);
  const total = data?.pages[0]?.total ?? 0;

  const loadMore = useCallback(() => {
    // Don't retry automatically after a failure, or we'd loop on a broken API.
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);

  const exportCsv = () => {
    // A plain navigation to a streaming endpoint: the browser writes the file
    // to disk as it arrives, so nothing large is held in JavaScript memory.
    const link = document.createElement("a");
    link.href = withDemoFlags(`/api/orders/export${queryString}`);
    link.download = "";
    link.click();
    toast.success(`Exporting ${formatNumber(total)} orders to CSV`);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <OrderFiltersBar />
        <Button onClick={exportCsv} disabled={!data || total === 0 || query.isPlaceholderData}>
          <DownloadIcon aria-hidden />
          Export CSV
        </Button>
      </div>

      <div className="bg-card flex h-[calc(100dvh-15rem)] min-h-[28rem] flex-col overflow-hidden rounded-xl border shadow-xs">
        {query.isPending ? (
          <TableSkeleton />
        ) : !data ? (
          <ErrorState
            title="Couldn't load orders"
            error={query.error!}
            onRetry={() => query.refetch()}
          />
        ) : total === 0 ? (
          <EmptyState
            title="No orders match these filters"
            description="Try a wider date range, a different search term or fewer statuses."
            actionLabel="Clear filters"
            onAction={() => setFilters(null)}
          />
        ) : (
          <div
            className={cn(
              "flex min-h-0 flex-1 flex-col transition-opacity",
              query.isPlaceholderData && "opacity-60",
            )}
            aria-busy={query.isPlaceholderData}
          >
            <OrdersGrid
              rows={rows}
              total={total}
              viewKey={data.pages[0].queryString}
              sort={filters.sort}
              onSortChange={(sort) => setFilters({ sort })}
              onOpen={setSelected}
              onEndReached={loadMore}
            />
          </div>
        )}

        {data && total > 0 && (
          <div className="text-muted-foreground flex min-h-11 items-center justify-between gap-3 border-t px-3 text-xs">
            <p role="status">
              <span data-testid="result-count" className="text-foreground font-medium">
                {formatNumber(total)}
              </span>{" "}
              {total === 1 ? "order" : "orders"}
            </p>
            {isFetchNextPageError ? (
              <div role="alert" className="flex items-center gap-2">
                <span className="text-destructive">Couldn&apos;t load more rows.</span>
                <Button size="sm" variant="outline" onClick={() => fetchNextPage()}>
                  Try again
                </Button>
              </div>
            ) : (
              <p className="flex items-center gap-2">
                {isFetchingNextPage && (
                  <Loader2Icon className="size-3.5 animate-spin" aria-hidden />
                )}
                <span data-testid="loaded-count">{formatNumber(rows.length)}</span> loaded
              </p>
            )}
          </div>
        )}
      </div>

      <OrderSheet order={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
