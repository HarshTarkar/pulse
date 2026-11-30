import type { Metadata } from "next";
import { Suspense } from "react";
import { OrdersSkeleton } from "@/components/orders/orders-skeleton";
import { OrdersView } from "@/components/orders/orders-view";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Orders"
        description="Search, filter and export every order. The current view lives in the URL."
      />
      {/* The filters read the URL, so this part renders on the client. */}
      <Suspense fallback={<OrdersSkeleton />}>
        <OrdersView />
      </Suspense>
    </div>
  );
}
