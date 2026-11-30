import type { NextRequest } from "next/server";
import { csvHeader, orderToCsvRow } from "@/lib/csv";
import { toDayString } from "@/lib/date-range";
import { simulateNetwork } from "@/server/http";
import { getOrderView } from "@/server/orders";

const CHUNK_ROWS = 2_000;

// GET /api/orders/export?<same filters as /api/orders>
// Streams the CSV in chunks instead of building one huge string, so memory
// stays flat and the download starts immediately, even for all 100k rows.
export async function GET(request: NextRequest) {
  const failure = await simulateNetwork(request);
  if (failure) return failure;

  const rows = getOrderView(request.nextUrl.searchParams);
  const encoder = new TextEncoder();
  let index = 0;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      // BOM so Excel opens the file as UTF-8.
      controller.enqueue(encoder.encode("﻿" + csvHeader()));
    },
    pull(controller) {
      const end = Math.min(index + CHUNK_ROWS, rows.length);
      let chunk = "";
      for (; index < end; index++) chunk += orderToCsvRow(rows[index]);
      controller.enqueue(encoder.encode(chunk));
      if (index >= rows.length) controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pulse-orders-${toDayString(Date.now())}.csv"`,
      "X-Total-Count": String(rows.length),
      "Cache-Control": "no-store",
    },
  });
}
