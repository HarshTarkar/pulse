// Helpers that make the mock API behave like a real network service.

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Adds 150–500ms of latency so loading states are actually visible, and
 * returns a 500 response when the request has `__fail=1`, so error states
 * can be demoed (the command palette has a toggle for this).
 * Set PULSE_LATENCY=0 to turn the delay off (the e2e tests do).
 */
export async function simulateNetwork(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (process.env.PULSE_LATENCY !== "0") {
    await sleep(150 + Math.random() * 350);
  }
  if (url.searchParams.get("__fail") === "1") {
    return Response.json({ error: "Simulated server error" }, { status: 500 });
  }
  return null;
}

export function intParam(
  params: URLSearchParams,
  name: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const value = Number.parseInt(params.get(name) ?? "", 10);
  if (Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}
