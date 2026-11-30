import { describe, expect, it } from "vitest";
import { csvField, csvHeader, orderToCsvRow } from "@/lib/csv";
import { order } from "./fixtures";

describe("CSV", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(csvField("a,b")).toBe('"a,b"');
    expect(csvField('27" Monitor')).toBe('"27"" Monitor"');
    expect(csvField("line\nbreak")).toBe('"line\nbreak"');
  });

  it("neutralises spreadsheet formulas but leaves numbers alone", () => {
    expect(csvField("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(csvField(-5)).toBe("-5");
  });

  it("writes one value per header column", () => {
    const columns = csvHeader().trim().split(",").length;
    expect(orderToCsvRow(order()).trim().split(",")).toHaveLength(columns);
  });
});
