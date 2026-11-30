import type { NextRequest } from "next/server";
import type { OrdersPage } from "@/lib/types";
import { intParam, simulateNetwork } from "@/server/http";
import { getOrderView } from "@/server/orders";
import { paginate } from "@/server/query";

// GET /api/orders?q&status&range&from&to&min&max&sort&cursor&limit
export async function GET(request: NextRequest) {
  const failure = await simulateNetwork(request);
  if (failure) return failure;

  const params = request.nextUrl.searchParams;
  const rows = getOrderView(params);
  const cursor = intParam(params, "cursor", 0, 0, rows.length);
  const limit = intParam(params, "limit", 100, 1, 500);

  const page = paginate(rows, cursor, limit);
  return Response.json({ ...page, total: rows.length } satisfies OrdersPage);
}
