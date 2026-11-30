import type { NextRequest } from "next/server";
import type { Customer, CustomersPage } from "@/lib/types";
import { getDb } from "@/server/db";
import { intParam, simulateNetwork } from "@/server/http";
import { createQueryCache, paginate } from "@/server/query";

const cache = createQueryCache<Customer[]>();

// GET /api/customers?q&cursor&limit — best customers (by lifetime value) first.
export async function GET(request: NextRequest) {
  const failure = await simulateNetwork(request);
  if (failure) return failure;

  const params = request.nextUrl.searchParams;
  const q = (params.get("q") ?? "").trim().toLowerCase();
  const db = getDb();

  const matches = cache.get(`${db.generatedAt}:${q}`, () =>
    db.customers
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.email.includes(q) ||
          c.id.toLowerCase().includes(q),
      )
      .sort((a, b) => b.lifetimeValue - a.lifetimeValue),
  );

  const cursor = intParam(params, "cursor", 0, 0, matches.length);
  const limit = intParam(params, "limit", 24, 1, 100);
  const page = paginate(matches, cursor, limit);
  return Response.json({
    ...page,
    total: matches.length,
  } satisfies CustomersPage);
}
