import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "./dataset";

type Data = typeof data;

function expectRejected(corrupt: (d: Data) => unknown) {
  const copy = structuredClone(data);
  corrupt(copy);
  expect(DatasetSchema.safeParse(copy).success).toBe(false);
}

function first<T>(items: T[]): T {
  const [item] = items;
  if (item === undefined) throw new Error("empty fixture");
  return item;
}

describe("DatasetSchema", () => {
  it("parses the real dataset", () => {
    const parsed = DatasetSchema.parse(data);
    expect(parsed.series).toHaveLength(1560);
    expect(parsed.markets).toHaveLength(13);
  });

  it.each<[string, (d: Data) => unknown]>([
    ["unknown market id", (d) => (first(d.series).marketId = "zz")],
    ["unknown product id", (d) => (first(d.series).productId = "zz")],
    ["unknown region id", (d) => (first(d.markets).regionId = "zz")],
    ["duplicate region", (d) => d.regions.push(first(d.regions))],
    ["duplicate product", (d) => d.products.push(first(d.products))],
    ["duplicate market", (d) => d.markets.push(first(d.markets))],
  ])("rejects: %s", (_name, corrupt) => {
    expectRejected(corrupt);
  });
});

describe("DatasetSchema series", () => {
  it.each<[string, (d: Data) => unknown]>([
    ["duplicate row", (d) => d.series.push(first(d.series))],
    ["missing row", (d) => d.series.pop()],
  ])("rejects: %s", (_name, corrupt) => {
    expectRejected(corrupt);
  });
});

describe("DatasetSchema periods and currency", () => {
  it.each<[string, (d: Data) => unknown]>([
    ["malformed period", (d) => (d.meta.periods[0] = "June 2024")],
    ["month 13", (d) => (d.meta.periods[0] = "2024-13")],
    ["unsorted periods", (d) => d.meta.periods.reverse()],
    ["repeated period", (d) => d.meta.periods.unshift("2024-06")],
    ["stale latestPeriod", (d) => (d.meta.latestPeriod = "2026-04")],
    ["series period outside meta", (d) => (first(d.series).period = "2023-01")],
    [
      "unknown anomaly period",
      (d) => {
        const market = d.markets.find((m) => m.kpis.anomalies.length > 0);
        if (!market) throw new Error("no anomaly in data");
        first(market.kpis.anomalies).period = "2023-01";
      },
    ],
    ["non-USD currency", (d) => (d.meta.currency = "EUR")],
  ])("rejects: %s", (_name, corrupt) => {
    expectRejected(corrupt);
  });
});
