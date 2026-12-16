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
