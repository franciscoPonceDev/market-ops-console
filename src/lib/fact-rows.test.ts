import { describe, expect, it } from "vitest";
import { dataset } from "@/components/chat/chat-test-utils";
import { factRows, firstIndexOfPeriod } from "./fact-rows";

describe("factRows", () => {
  it.each([
    ["the portfolio", {}, 13 * 5 * 24],
    ["a region", { regionId: "eu" }, 5 * 5 * 24],
    ["a market", { marketId: "de" }, 5 * 24],
    ["a product in a market", { marketId: "de", productId: "veltrix" }, 24],
  ])("has one row per market, product and month for %s", (_, node, count) => {
    expect(factRows(dataset, node)).toHaveLength(count);
  });

  it("runs newest month first, then by market and product", () => {
    const names = factRows(dataset, {}).map(
      (r) => `${r.period} ${r.market} ${r.product}`,
    );
    expect(names.slice(0, 2)).toEqual([
      "2026-05 Australia Calyx",
      "2026-05 Australia Nuvora",
    ]);
    expect(names[13 * 5]).toBe("2026-04 Australia Calyx");
  });

  const rows = factRows(dataset, { marketId: "de", productId: "veltrix" });
  const raw = (period: string) =>
    dataset.series.find(
      (r) =>
        r.marketId === "de" && r.productId === "veltrix" && r.period === period,
    );

  it("carries the names, figures and changes", () => {
    const may = raw("2026-05");
    if (!may) throw new Error("no May row");
    const row = rows.find((r) => r.period === "2026-05");
    expect(row).toMatchObject({
      market: "Germany",
      product: "Veltrix",
      actual: may.actual,
      forecast: may.forecast,
      units: may.units,
      priorYear: may.priorYear,
    });
    expect(row?.momPct).toBeCloseTo(
      (may.actual / (raw("2026-04")?.actual ?? 0) - 1) * 100,
    );
    expect(row?.yoyPct).toBeCloseTo((may.actual / may.priorYear - 1) * 100);
    expect(row?.attainmentPct).toBeCloseTo((may.actual / may.forecast) * 100);
  });

  it("has no month-on-month change in the first month", () => {
    expect(rows.find((r) => r.period === "2024-06")?.momPct).toBeNull();
  });
});

describe("firstIndexOfPeriod", () => {
  const rows = [{ period: "b" }, { period: "a" }, { period: "a" }];

  it("finds the first row of the month in the order given", () => {
    expect(firstIndexOfPeriod(rows, "a")).toBe(1);
  });

  it("is -1 when no row has the month", () => {
    expect(firstIndexOfPeriod(rows, "c")).toBe(-1);
  });
});
