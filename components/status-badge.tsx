import { capitalize } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

export const STATUS_COLOR: Record<OrderStatus, string> = {
  pending: "var(--status-pending)",
  processing: "var(--status-processing)",
  shipped: "var(--status-shipped)",
  delivered: "var(--status-delivered)",
  cancelled: "var(--status-cancelled)",
  refunded: "var(--status-refunded)",
};

// A coloured dot plus a text label: status never relies on colour alone, and
// the text keeps full contrast in both themes.
export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className="bg-card inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap">
      <span
        className="size-1.5 rounded-full"
        style={{ background: STATUS_COLOR[status] }}
        aria-hidden
      />
      {capitalize(status)}
    </span>
  );
}
