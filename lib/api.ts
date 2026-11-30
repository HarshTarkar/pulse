// The only place the UI talks to the network.

/** Forwards the `?__fail=1` demo flag from the address bar to the API. */
export function withDemoFlags(path: string): string {
  if (typeof window === "undefined") return path;
  if (new URLSearchParams(window.location.search).get("__fail") !== "1") return path;
  return `${path}${path.includes("?") ? "&" : "?"}__fail=1`;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(withDemoFlags(path), { signal });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new ApiError(body?.error ?? `Request failed (${response.status})`, response.status);
  }
  return response.json() as Promise<T>;
}
