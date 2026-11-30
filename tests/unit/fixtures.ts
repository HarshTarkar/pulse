import type { Order } from "@/lib/types";

let seq = 0;

export function order(overrides: Partial<Order> = {}): Order {
  seq++;
  return {
    id: `ORD-${100000 + seq}`,
    createdAt: "2026-11-01T12:00:00.000Z",
    customerId: "CUS-00001",
    customerName: "Ada Lovelace",
    customerEmail: "ada@example.com",
    product: "Mechanical Keyboard",
    category: "Electronics",
    quantity: 1,
    total: 100,
    status: "delivered",
    channel: "Web",
    country: "United Kingdom",
    ...overrides,
  };
}
