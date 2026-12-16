import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { radarSeries, totals } from "@/lib/selectors";
import { radarModel } from "./radar-model";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;
type Input = Parameters<typeof radarModel>[1];
const model = (input: Partial<Input> = {}) =>
  radarModel(dataset, {
    level: "market",
    ids: ["de", "gb"],
    period: latestPeriod,
    ...input,
  });
const keys = (input?: Partial<Input>) => model(input).axes.map((a) => a.key);

describe("radarModel figures", () => {
  it("has the raw value, a whole 0 to 100 score and text per series and axis", () => {
    const [de] = model().series;
    const [scaled] = radarSeries(dataset, {
      level: "market",
      ids: ["de"],
      period: latestPeriod,
    });
    const at = totals(dataset, { marketId: "de" }, latestPeriod);
    expect(de?.name).toBe("Germany");
    expect(de?.values.revenue).toEqual({
      raw: at?.actual,
      score: Math.round(scaled?.values.revenue.scaled ?? NaN),
      text: "$1.68M",
    });
    expect(de?.values.share?.text).toBe("8.9%");
  });

  it("shows whole dollars while revenue stays under $1M", () => {
    const [de] = model({ productId: "veltrix" }).series;
    expect(de?.values.revenue?.text).toMatch(/^\$[\d,]+$/);
  });

  it("counts the peers the scores are measured against", () => {
    expect(model().peerCount).toBe(13);
    expect(model({ level: "region", ids: ["eu"] }).peerCount).toBe(4);
  });
});

describe("radarModel axes", () => {
  it("has four axes for markets at the latest month", () => {
    expect(model().axes).toEqual([
      { key: "revenue", label: "Revenue" },
      { key: "yoy", label: "YoY" },
      { key: "attainment", label: "Vs forecast" },
      { key: "share", label: "Share" },
    ]);
    expect(model().omitted).toEqual([]);
  });

  it.each([
    ["another month", { period: "2026-03" }],
    ["one product", { productId: "veltrix" }],
    ["regions", { level: "region" as const, ids: ["eu", "na"] }],
  ])("leaves share out for %s, and says so", (_, input) => {
    expect(keys(input)).toEqual(["revenue", "yoy", "attainment"]);
    expect(model(input).omitted).toEqual(["Share"]);
  });
});

describe("radarModel status and links", () => {
  it("gives a market's status only where it applies", () => {
    expect(model().series.map((s) => s.status)).toEqual([
      "off_track",
      "at_risk",
    ]);
    expect(model({ period: "2026-03" }).series[0]?.status).toBeNull();
    expect(model({ productId: "veltrix" }).series[0]?.status).toBeNull();
    expect(
      model({ level: "region", ids: ["eu"] }).series[0]?.status,
    ).toBeNull();
    expect(model().showStatus).toBe(true);
    expect(model({ period: "2026-03" }).showStatus).toBe(false);
  });

  it("names each series and keeps the product in the node it links to", () => {
    expect(model({ productId: "veltrix" }).series[0]?.node).toEqual({
      marketId: "de",
      productId: "veltrix",
    });
    const [eu] = model({ level: "region", ids: ["eu"] }).series;
    expect(eu?.name).toBe("Europe");
    expect(eu?.node).toEqual({ regionId: "eu", productId: undefined });
  });
});
