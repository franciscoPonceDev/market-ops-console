import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { nodeName, resolveView } from "./resolve-view";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;
const view = (raw: Parameters<typeof resolveView>[1]) =>
  resolveView(dataset, raw);

describe("resolveView", () => {
  it("shows the portfolio at the latest period for an empty URL", () => {
    expect(view({})).toEqual({
      node: {},
      level: "portfolio",
      period: latestPeriod,
      ignored: [],
    });
  });

  it.each([
    [{ region: "eu" }, { regionId: "eu" }, "region"],
    [{ market: "de" }, { marketId: "de" }, "market"],
    [
      { market: "de", product: "veltrix" },
      { marketId: "de", productId: "veltrix" },
      "product",
    ],
    [{ product: "veltrix" }, { productId: "veltrix" }, "product"],
    [
      { region: "eu", product: "veltrix" },
      { regionId: "eu", productId: "veltrix" },
      "product",
    ],
  ] as const)("resolves %o", (raw, node, level) => {
    expect(view({ ...raw, period: "2026-03" })).toEqual({
      node,
      level,
      period: "2026-03",
      ignored: [],
    });
  });

  it("lets a market win over a conflicting region, and names the region", () => {
    expect(view({ region: "apac", market: "de" })).toMatchObject({
      node: { marketId: "de" },
      level: "market",
      ignored: [{ param: "region", value: "apac" }],
    });
  });

  it("says nothing about a region the market is in", () => {
    expect(view({ region: "eu", market: "de" })).toMatchObject({
      node: { marketId: "de" },
      ignored: [],
    });
  });

  it("drops an unknown value and says which param and value", () => {
    expect(view({ region: "zz" }).ignored).toEqual([
      { param: "region", value: "zz" },
    ]);
    expect(view({ product: "nope" })).toMatchObject({
      node: {},
      level: "portfolio",
      ignored: [{ param: "product", value: "nope" }],
    });
    expect(view({ period: "1999-01" })).toMatchObject({
      period: latestPeriod,
      ignored: [{ param: "period", value: "1999-01" }],
    });
    expect(view({ market: "zz" })).toMatchObject({
      node: {},
      ignored: [{ param: "market", value: "zz" }],
    });
  });

  it("keeps a good region when the market is bad", () => {
    expect(view({ region: "eu", market: "zz" })).toMatchObject({
      node: { regionId: "eu" },
      level: "region",
      ignored: [{ param: "market", value: "zz" }],
    });
  });

  it("names an unknown region even when the market is good", () => {
    expect(view({ region: "zz", market: "de" })).toMatchObject({
      node: { marketId: "de" },
      ignored: [{ param: "region", value: "zz" }],
    });
  });

  it("names an unknown mode and accepts a known one", () => {
    expect(view({ mode: "Analyst" }).ignored).toEqual([
      { param: "mode", value: "Analyst" },
    ]);
    expect(view({ mode: "analyst" }).ignored).toEqual([]);
    expect(view({ mode: "executive" }).ignored).toEqual([]);
  });

  it("treats an empty string as absent", () => {
    expect(view({ region: "", market: "", product: "", period: "" })).toEqual({
      node: {},
      level: "portfolio",
      period: latestPeriod,
      ignored: [],
    });
  });
});

describe("nodeName", () => {
  it.each([
    [{}, "Portfolio"],
    [{ marketId: "de" }, "Germany"],
    [{ regionId: "eu" }, "Europe"],
    [{ productId: "veltrix" }, "Veltrix"],
    [{ marketId: "de", productId: "veltrix" }, "Veltrix in Germany"],
  ])("names %o as %s", (node, name) => {
    expect(nodeName(dataset, node)).toBe(name);
  });
});
