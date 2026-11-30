// Shared domain types. Used by the mock API (server/) and the UI, so the
// network contract is type-checked end to end.

export const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const CATEGORIES = [
  "Electronics",
  "Apparel",
  "Home & Kitchen",
  "Beauty",
  "Sports",
  "Books",
  "Toys",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CHANNELS = ["Web", "Mobile app", "Marketplace"] as const;
export type Channel = (typeof CHANNELS)[number];

export type Order = {
  id: string;
  createdAt: string; // ISO timestamp
  customerId: string;
  customerName: string;
  customerEmail: string;
  product: string;
  category: Category;
  quantity: number;
  total: number; // USD, 2 decimals
  status: OrderStatus;
  channel: Channel;
  country: string;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  city: string;
  country: string;
  firstOrderAt: string;
  lastOrderAt: string;
  orderCount: number;
  lifetimeValue: number;
};

export type OrdersPage = {
  rows: Order[];
  nextCursor: number | null;
  total: number;
};

export type Kpi = {
  value: number;
  previous: number;
  /** Fractional change vs previous period, e.g. 0.12 = +12%. Null when previous is 0. */
  change: number | null;
};

export type SeriesPoint = {
  date: string; // yyyy-MM-dd (start of bucket)
  revenue: number;
  orders: number;
  /** Orders that count towards revenue (not cancelled or refunded). */
  paidOrders: number;
  newCustomers: number;
};

export type CustomersPage = {
  rows: Customer[];
  nextCursor: number | null;
  total: number;
};

export type Metrics = {
  range: { from: string; to: string; bucket: "day" | "week" };
  kpis: {
    revenue: Kpi;
    orders: Kpi;
    averageOrderValue: Kpi;
    newCustomers: Kpi;
  };
  series: SeriesPoint[];
  byCategory: { category: Category; revenue: number; orders: number }[];
  byStatus: { status: OrderStatus; count: number }[];
  recentOrders: Order[];
};

export type CustomerDetail = Customer & { orders: Order[] };
