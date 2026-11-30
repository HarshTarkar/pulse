import type { NextRequest } from "next/server";
import type { CustomerDetail } from "@/lib/types";
import { getDb } from "@/server/db";
import { simulateNetwork } from "@/server/http";

// GET /api/customers/:id — profile plus their 100 most recent orders.
export async function GET(request: NextRequest, ctx: RouteContext<"/api/customers/[id]">) {
  const failure = await simulateNetwork(request);
  if (failure) return failure;

  const { id } = await ctx.params;
  const db = getDb();
  const customer = db.customersById.get(id);
  if (!customer) {
    return Response.json({ error: `Customer ${id} not found` }, { status: 404 });
  }

  const orders = (db.ordersByCustomer.get(id) ?? []).slice(0, 100);
  return Response.json({ ...customer, orders } satisfies CustomerDetail);
}
