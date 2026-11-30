import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomerGridSkeleton } from "@/components/customers/customers-skeleton";
import { CustomersView } from "@/components/customers/customers-view";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage() {
  return (
    <div className="flex flex-1 flex-col gap-5">
      <PageHeader title="Customers" description="Find a customer and see their order history." />
      <Suspense fallback={<CustomerGridSkeleton />}>
        <CustomersView />
      </Suspense>
    </div>
  );
}
