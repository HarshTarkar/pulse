import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { connection } from "next/server";
import { Suspense } from "react";
import { OverviewSkeleton } from "@/components/overview/overview-skeleton";
import { OverviewView } from "@/components/overview/overview-view";
import { PageHeader } from "@/components/page-header";
import { resolveRange } from "@/lib/date-range";
import { loadOverviewParams, serializeOverviewParams } from "@/lib/order-params";
import { metricsQueryKey } from "@/lib/query-keys";
import { getDb } from "@/server/db";
import { computeMetrics } from "@/server/metrics";

// The shell (this fallback) is prerendered; the data streams in behind it.
export default function OverviewPage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-5">
          <PageHeader title="Overview" description="How the store is performing." />
          <OverviewSkeleton />
        </div>
      }
    >
      <PrefetchedOverview searchParams={searchParams} />
    </Suspense>
  );
}

/**
 * Computes the first view's metrics on the server and hands them to TanStack
 * Query, so the numbers are in the HTML instead of waiting for JavaScript and
 * then an API call. Later range changes are fetched on the client as usual.
 */
async function PrefetchedOverview({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // The metrics depend on the current date, so this must run per request.
  await connection();
  const raw = await searchParams;
  const queryClient = new QueryClient();

  // With the error demo on, let the client request fail and show the error state.
  if (raw.__fail !== "1") {
    const params = loadOverviewParams(raw);
    const db = getDb();
    queryClient.setQueryData(
      metricsQueryKey(serializeOverviewParams(params)),
      computeMetrics(db.orders, db.customers, resolveRange(params.range, params.from, params.to)),
    );
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <OverviewView />
    </HydrationBoundary>
  );
}
