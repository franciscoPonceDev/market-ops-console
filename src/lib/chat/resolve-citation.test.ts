import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { resolveCitation } from "./resolve-citation";

const dataset = DatasetSchema.parse(data);
const resolve = (citation: Parameters<typeof resolveCitation>[1]) =>
  resolveCitation(dataset, citation);

describe("resolveCitation", () => {
  it("gives a market and month its name, real values and selection", () => {
    const result = resolve({ marketId: "de", period: "2026-03", label: "x" });
    expect(result).toMatchObject({
      resolved: true,
      name: "Germany",
      period: "2026-03",
      selection: { marketId: "de", period: "2026-03" },
      values: { actual: 1211930, forecast: 1314025 },
    });
    if (!result.resolved) throw new Error("unresolved");
    expect(result.values.momPct).toBeCloseTo(-27.2, 1);
    expect(result.values.yoyPct).toBeCloseTo(-31, 1);
  });

  it.each([
    [{ regionId: "apac" }, "APAC", 9491556],
    [{ productId: "veltrix", marketId: "de" }, "Veltrix in Germany", null],
    [{ productId: "veltrix", regionId: "eu" }, "Veltrix in Europe", null],
    [{ productId: "veltrix" }, "Veltrix", null],
    [{ regionId: "eu", marketId: "de" }, "Germany", 1676586],
    [{}, "Portfolio", 22850419],
  ])("names and sums %o", (ids, name, actual) => {
    const result = resolve({ ...ids, period: "2026-05" });
    expect(result).toMatchObject({ resolved: true, name });
    if (actual) expect(result).toMatchObject({ values: { actual } });
  });

  it("uses the latest period when none is cited", () => {
    expect(resolve({ marketId: "de" })).toMatchObject({
      period: "2026-05",
      selection: { marketId: "de", period: "2026-05" },
    });
  });

  it.each([
    ["a market at the latest period", { marketId: "es" }, "off_track"],
    ["an earlier period", { marketId: "es", period: "2026-03" }, null],
    ["one product", { marketId: "es", productId: "veltrix" }, null],
    ["a region", { regionId: "eu" }, null],
  ])(
    "gives the status only where it applies: %s",
    (_name, citation, status) => {
      expect(resolve(citation)).toMatchObject({ resolved: true, status });
    },
  );

  it.each([
    ["an unknown market", { marketId: "xx" }, "No market “xx”"],
    ["an unknown region", { regionId: "xx" }, "No region “xx”"],
    ["an unknown product", { productId: "xx" }, "No product “xx”"],
    [
      "a period outside the data",
      { marketId: "de", period: "2027-01" },
      "No data for “2027-01”",
    ],
    [
      "a malformed period",
      { marketId: "de", period: "May" },
      "No data for “May”",
    ],
    [
      "a market outside the cited region",
      { marketId: "de", regionId: "apac" },
      "Germany isn't in APAC",
    ],
    ["only a label", {}, "No source given"],
    // Never widened to the portfolio or the region, with figures nobody cited.
    ["an empty market", { marketId: "", period: "2026-05" }, "No market “”"],
    ["an empty region", { regionId: "", marketId: "de" }, "No region “”"],
    ["an empty product", { productId: "", marketId: "de" }, "No product “”"],
  ])("does not resolve %s", (_name, ids, reason) => {
    expect(resolve({ ...ids, label: "Hint" })).toEqual({
      resolved: false,
      reason,
      label: "Hint",
    });
  });
});
