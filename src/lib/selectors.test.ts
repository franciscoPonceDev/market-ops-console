import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import * as select from "./selectors";

const dataset = DatasetSchema.parse(data);

describe("slicePeriods", () => {
  const items = ["2026-01", "2026-02", "2026-03"].map((period) => ({ period }));
  const periods = (from?: string, to?: string) =>
    select.slicePeriods(items, from, to).map((i) => i.period);

  it("keeps an inclusive range, open at either end", () => {
    expect(periods("2026-02", "2026-02")).toEqual(["2026-02"]);
    expect(periods("2026-02")).toEqual(["2026-02", "2026-03"]);
    expect(periods(undefined, "2026-02")).toEqual(["2026-01", "2026-02"]);
    expect(periods()).toHaveLength(3);
  });
});

describe("trend", () => {
  const actualAt = (node: select.Node, period: string) =>
    select.trend(dataset, node).find((p) => p.period === period)?.actual;
  const raw = (match: (r: (typeof data.series)[number]) => boolean) =>
    data.series.filter(match).reduce((sum, r) => sum + r.actual, 0);

  it("sums the whole portfolio per period, oldest first", () => {
    const points = select.trend(dataset, {});
    expect(points.map((p) => p.period)).toEqual(data.meta.periods);
    expect(actualAt({}, "2026-05")).toBe(raw((r) => r.period === "2026-05"));
  });

  it("intersects the node fields", () => {
    expect(actualAt({ marketId: "de", productId: "veltrix" }, "2026-03")).toBe(
      raw(
        (r) =>
          r.marketId === "de" &&
          r.productId === "veltrix" &&
          r.period === "2026-03",
      ),
    );
    expect(select.trend(dataset, { regionId: "apac", marketId: "de" })).toEqual(
      [],
    );
  });
});
