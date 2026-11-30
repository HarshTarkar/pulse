import type { NextRequest } from "next/server";
import { resolveRange } from "@/lib/date-range";
import { loadOverviewParams } from "@/lib/order-params";
import { getDb } from "@/server/db";
import { simulateNetwork } from "@/server/http";
import { computeMetrics } from "@/server/metrics";

// GET /api/metrics?range&from&to
export async function GET(request: NextRequest) {
  const failure = await simulateNetwork(request);
  if (failure) return failure;

  const { range, from, to } = loadOverviewParams(request.nextUrl.searchParams);
  const db = getDb();
  return Response.json(computeMetrics(db.orders, db.customers, resolveRange(range, from, to)));
}
