import { createColumnHelper } from "@tanstack/react-table";
import { StatusBadge } from "@/components/status-badge";
import { formatCurrency, formatDate } from "@/lib/format";
import type { SortKey } from "@/lib/order-params";
import type { Order } from "@/lib/types";

const column = createColumnHelper<Order>();

export const orderColumns = [
  column.accessor("id", {
    header: "Order",
    cell: (c) => <span className="font-mono text-xs">{c.getValue()}</span>,
  }),
  column.accessor("customerName", {
    header: "Customer",
    cell: (c) => (
      <div className="min-w-0">
        <div className="truncate font-medium">{c.getValue()}</div>
        <div className="text-muted-foreground truncate text-xs">{c.row.original.customerEmail}</div>
      </div>
    ),
  }),
  column.accessor("product", {
    header: "Product",
    enableSorting: false,
    cell: (c) => (
      <div className="min-w-0">
        <div className="truncate">{c.getValue()}</div>
        <div className="text-muted-foreground truncate text-xs">
          {c.row.original.category} · Qty {c.row.original.quantity}
        </div>
      </div>
    ),
  }),
  column.accessor("createdAt", {
    header: "Date",
    cell: (c) => <span className="whitespace-nowrap">{formatDate(c.getValue())}</span>,
  }),
  column.accessor("status", {
    header: "Status",
    cell: (c) => <StatusBadge status={c.getValue()} />,
  }),
  column.accessor("total", {
    header: "Total",
    cell: (c) => <span className="font-medium tabular-nums">{formatCurrency(c.getValue())}</span>,
  }),
];

/** One CSS grid template shared by the header and every row keeps columns aligned. */
export const GRID_TEMPLATE =
  "grid-cols-[7.5rem_minmax(11rem,1.3fr)_minmax(12rem,1.5fr)_7.5rem_8rem_7rem]";

export const SORTABLE_ASC_FIRST: ReadonlySet<SortKey> = new Set(["customerName", "status"]);
