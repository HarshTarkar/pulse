import { describe, expect, it } from "vitest";
import { loadOrderParams, serializeOrderParams } from "@/lib/order-params";

describe("order URL params", () => {
  it("uses defaults for an empty URL", () => {
    const p = loadOrderParams(new URLSearchParams());
    expect(p).toMatchObject({
      q: "",
      status: [],
      range: "all",
      min: null,
      sort: { key: "createdAt", desc: true },
    });
  });

  it("round-trips filters through the URL", () => {
    const url = serializeOrderParams({
      q: "headphones",
      status: ["shipped", "delivered"],
      range: "90d",
      min: 50,
      sort: { key: "total", desc: false },
    });
    expect(url).toBe("?q=headphones&status=shipped,delivered&range=90d&min=50&sort=total.asc");
    const parsed = loadOrderParams(new URLSearchParams(url));
    expect(parsed.status).toEqual(["shipped", "delivered"]);
    expect(parsed.sort).toEqual({ key: "total", desc: false });
  });

  it("keeps defaults out of the URL so links stay short", () => {
    expect(
      serializeOrderParams({
        q: "",
        range: "all",
        sort: { key: "createdAt", desc: true },
      }),
    ).toBe("");
  });

  it("drops invalid values instead of crashing", () => {
    const p = loadOrderParams(new URLSearchParams("status=lost&sort=hack.up&range=forever"));
    expect(p.status).toEqual([]);
    expect(p.sort).toEqual({ key: "createdAt", desc: true });
    expect(p.range).toBe("all");
  });
});
