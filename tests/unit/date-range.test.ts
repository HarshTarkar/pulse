import { describe, expect, it } from "vitest";
import { DAY_MS, previousRange, resolveRange } from "@/lib/date-range";

const now = Date.parse("2026-11-30T15:30:00Z");
const endOfToday = Date.parse("2026-12-01T00:00:00Z");

describe("resolveRange", () => {
  it("includes today in presets", () => {
    const r = resolveRange("7d", null, null, now);
    expect(r.to).toBe(endOfToday);
    expect(r.from).toBe(endOfToday - 7 * DAY_MS);
  });

  it("returns an unbounded range for all time", () => {
    expect(resolveRange("all", null, null, now)).toEqual({
      from: null,
      to: null,
    });
  });

  it("treats a custom range as inclusive of both days", () => {
    const r = resolveRange("custom", "2026-01-01", "2026-01-31", now);
    expect(r.from).toBe(Date.parse("2026-01-01T00:00:00Z"));
    expect(r.to).toBe(Date.parse("2026-02-01T00:00:00Z"));
  });

  it("ignores malformed custom dates", () => {
    expect(resolveRange("custom", "yesterday", "2026-13-99", now)).toEqual({
      from: null,
      to: null,
    });
  });
});

describe("previousRange", () => {
  it("returns the period of equal length right before", () => {
    expect(previousRange({ from: 100, to: 150 })).toEqual({
      from: 50,
      to: 100,
    });
  });
});
