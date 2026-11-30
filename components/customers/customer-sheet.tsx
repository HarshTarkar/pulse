"use client";

import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/api";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { CustomerDetail } from "@/lib/types";
import { CustomerAvatar } from "./customer-avatar";

export function CustomerSheet({
  customerId,
  onClose,
}: {
  customerId: string | null;
  onClose: () => void;
}) {
  return (
    <Sheet open={customerId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        className="data-[side=right]:sm:max-w-md"
        onCloseAutoFocus={(event) => {
          // Return focus to the card that opened the sheet (if it's on screen).
          const card = document.querySelector<HTMLElement>('[data-last-opened="true"]');
          if (card) {
            event.preventDefault();
            card.focus();
          }
        }}
      >
        {customerId && <CustomerDetails id={customerId} />}
      </SheetContent>
    </Sheet>
  );
}

function CustomerDetails({ id }: { id: string }) {
  const query = useQuery({
    queryKey: ["customer", id],
    queryFn: ({ signal }) =>
      fetchJson<CustomerDetail>(`/api/customers/${encodeURIComponent(id)}`, signal),
  });
  const customer = query.data;

  if (!customer) {
    return (
      <>
        <SheetHeader>
          <SheetTitle>Customer</SheetTitle>
          <SheetDescription>{id}</SheetDescription>
        </SheetHeader>
        {query.isError ? (
          <ErrorState
            title="Couldn't load this customer"
            error={query.error}
            onRetry={() => query.refetch()}
          />
        ) : (
          <div role="status" aria-label="Loading customer" className="flex flex-col gap-3 px-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        )}
      </>
    );
  }

  const stats = [
    ["Lifetime value", formatCurrency(customer.lifetimeValue)],
    ["Orders", formatNumber(customer.orderCount)],
    ["Customer since", formatDate(customer.firstOrderAt)],
    ["Last order", formatDate(customer.lastOrderAt)],
  ];

  return (
    <>
      <SheetHeader className="flex-row items-center gap-3">
        <CustomerAvatar name={customer.name} />
        <div className="min-w-0">
          <SheetTitle className="truncate">{customer.name}</SheetTitle>
          <SheetDescription className="truncate">
            {customer.email} · {customer.city}, {customer.country}
          </SheetDescription>
        </div>
      </SheetHeader>

      <dl className="grid grid-cols-2 gap-2 px-4">
        {stats.map(([label, value]) => (
          <div key={label} className="bg-muted/60 rounded-lg p-3">
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd className="mt-0.5 font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <h3 className="px-4 font-medium">
        Order history
        {customer.orderCount > customer.orders.length && (
          <span className="text-muted-foreground font-normal">
            {" "}
            (latest {customer.orders.length})
          </span>
        )}
      </h3>
      {/* Focusable so keyboard users can scroll it. */}
      <ul
        tabIndex={0}
        aria-label="Order history"
        className="focus-visible:ring-ring mx-4 mb-4 min-h-0 flex-1 divide-y overflow-y-auto rounded-md outline-none focus-visible:ring-2"
      >
        {customer.orders.map((order) => (
          <li key={order.id} className="flex items-center gap-3 px-1 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{order.product}</p>
              <p className="text-muted-foreground text-xs">
                {order.id} · {formatDate(order.createdAt)}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="font-medium tabular-nums">{formatCurrency(order.total)}</span>
              <StatusBadge status={order.status} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
