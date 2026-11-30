import type { Order } from "./types";

/** Quotes a CSV field when needed (RFC 4180) and blocks spreadsheet formula injection. */
export function csvField(value: string | number): string {
  let s = String(value);
  // A cell starting with = + - @ would be run as a formula by Excel/Sheets.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const ORDER_CSV_COLUMNS: {
  header: string;
  value: (o: Order) => string | number;
}[] = [
  { header: "Order ID", value: (o) => o.id },
  { header: "Date", value: (o) => o.createdAt },
  { header: "Customer", value: (o) => o.customerName },
  { header: "Email", value: (o) => o.customerEmail },
  { header: "Product", value: (o) => o.product },
  { header: "Category", value: (o) => o.category },
  { header: "Quantity", value: (o) => o.quantity },
  { header: "Total (USD)", value: (o) => o.total.toFixed(2) },
  { header: "Status", value: (o) => o.status },
  { header: "Channel", value: (o) => o.channel },
  { header: "Country", value: (o) => o.country },
];

export function csvHeader(): string {
  return ORDER_CSV_COLUMNS.map((c) => csvField(c.header)).join(",") + "\r\n";
}

export function orderToCsvRow(order: Order): string {
  return ORDER_CSV_COLUMNS.map((c) => csvField(c.value(order))).join(",") + "\r\n";
}
