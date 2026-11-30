"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useQueryStates } from "nuqs";
import { DateRangePicker } from "@/components/date-range-picker";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { fetchJson } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/format";
import { overviewParsers, serializeOverviewParams } from "@/lib/order-params";
import { metricsQueryKey } from "@/lib/query-keys";
import type { Metrics } from "@/lib/types";
import { cn } from "@/lib/utils";
import { KpiCard } from "./kpi-card";
import { OverviewSkeleton } from "./overview-skeleton";
import { CategoryPanel, RecentOrdersPanel, RevenuePanel, StatusPanel } from "./panels";

export function OverviewView() {
  const [params, setParams] = useQueryStates(overviewParsers, {
    history: "replace",
  });
  const queryString = serializeOverviewParams(params);
  const query = useQuery({
    queryKey: metricsQueryKey(queryString),
    queryFn: ({ signal }) => fetchJson<Metrics>(`/api/metrics${queryString}`, signal),
    placeholderData: keepPreviousData,
  });
  const metrics = query.data;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader
        title="Overview"
        description="How the store is performing."
        actions={<DateRangePicker value={params} onChange={setParams} />}
      />

      {query.isPending ? (
        <OverviewSkeleton />
      ) : !metrics ? (
        <ErrorState
          title="Couldn't load the overview"
          error={query.error!}
          onRetry={() => query.refetch()}
        />
      ) : metrics.kpis.orders.value === 0 ? (
        <EmptyState
          title="No orders in this period"
          description="Pick a different date range to see your store's performance."
          actionLabel="Show last 30 days"
          onAction={() => setParams(null)}
        />
      ) : (
        <div
          className={cn(
            "flex flex-col gap-4 transition-opacity",
            query.isPlaceholderData && "opacity-60",
          )}
          aria-busy={query.isPlaceholderData}
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Revenue"
              kpi={metrics.kpis.revenue}
              format={formatCurrency}
              trend={metrics.series.map((p) => p.revenue)}
            />
            <KpiCard
              label="Orders"
              kpi={metrics.kpis.orders}
              format={formatNumber}
              trend={metrics.series.map((p) => p.orders)}
            />
            <KpiCard
              label="Average order value"
              kpi={metrics.kpis.averageOrderValue}
              format={formatCurrency}
              trend={metrics.series.map((p) => (p.paidOrders ? p.revenue / p.paidOrders : 0))}
            />
            <KpiCard
              label="New customers"
              kpi={metrics.kpis.newCustomers}
              format={formatNumber}
              trend={metrics.series.map((p) => p.newCustomers)}
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <RevenuePanel metrics={metrics} />
            <StatusPanel metrics={metrics} />
            <RecentOrdersPanel metrics={metrics} />
            <CategoryPanel metrics={metrics} />
          </div>
        </div>
      )}
    </div>
  );
}
