"use client";

import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type { Order } from "@/lib/types";

export function OrderSheet({ order, onClose }: { order: Order | null; onClose: () => void }) {
  return (
    <Sheet open={order !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        className="overflow-y-auto"
        // The sheet has no trigger button, so we return focus to the row ourselves.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          document.querySelector<HTMLElement>('[role="grid"] [role="row"][tabindex="0"]')?.focus();
        }}
      >
        {order && <OrderDetails order={order} />}
      </SheetContent>
    </Sheet>
  );
}

function OrderDetails({ order }: { order: Order }) {
  const details: [string, React.ReactNode][] = [
    ["Placed", formatDateTime(order.createdAt)],
    ["Product", order.product],
    ["Category", order.category],
    ["Quantity", order.quantity],
    ["Total", formatCurrency(order.total)],
    ["Channel", order.channel],
    ["Customer", order.customerName],
    ["Email", order.customerEmail],
    ["Country", order.country],
  ];

  return (
    <>
      <SheetHeader>
        <SheetTitle className="font-mono text-lg">{order.id}</SheetTitle>
        <SheetDescription asChild>
          <div>
            <StatusBadge status={order.status} />
          </div>
        </SheetDescription>
      </SheetHeader>
      <dl className="divide-y px-4">
        {details.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium break-all">{value}</dd>
          </div>
        ))}
      </dl>
      <SheetFooter>
        <Button asChild variant="outline">
          <Link href={`/customers?customer=${order.customerId}`}>
            View customer
            <ArrowRightIcon aria-hidden />
          </Link>
        </Button>
      </SheetFooter>
    </>
  );
}
