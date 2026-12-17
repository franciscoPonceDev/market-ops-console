import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { liveUpdate } from "./generate";

const dataset = DatasetSchema.parse(data);

describe("liveUpdate", () => {
  it("gives the same numbers for the same tick and others for another", () => {
    expect(liveUpdate(dataset, 7)).toEqual(liveUpdate(dataset, 7));
    expect(liveUpdate(dataset, 7).rows).not.toEqual(
      liveUpdate(dataset, 8).rows,
    );
  });

  it("matches the published figures at tick 0", () => {
    const published = dataset.series
      .filter((row) => row.period === dataset.meta.latestPeriod)
      .map(({ marketId, productId, actual, units }) => ({
        marketId,
        productId,
        actual,
        units,
      }));
    expect(liveUpdate(dataset, 0).rows).toEqual(published);
  });

  it("covers every market and product once, for the latest month", () => {
    const update = liveUpdate(dataset, 3);
    const expected = dataset.markets.flatMap((market) =>
      dataset.products.map((product) => `${market.id} ${product.id}`),
    );
    expect(update.period).toBe(dataset.meta.latestPeriod);
    expect(
      update.rows.map((r) => `${r.marketId} ${r.productId}`).sort(),
    ).toEqual(expected.sort());
  });

  it("keeps every figure within 3% of the published one, as whole numbers", () => {
    const published = new Map(
      dataset.series
        .filter((row) => row.period === dataset.meta.latestPeriod)
        .map((row) => [`${row.marketId} ${row.productId}`, row]),
    );
    for (let tick = 0; tick < 2000; tick++) {
      for (const row of liveUpdate(dataset, tick).rows) {
        const base = published.get(`${row.marketId} ${row.productId}`);
        if (!base) throw new Error("unknown row");
        for (const key of ["actual", "units"] as const) {
          expect(Number.isInteger(row[key])).toBe(true);
          // Rounding to a whole number can add half a unit on top of 3%.
          expect(Math.abs(row[key] - base[key])).toBeLessThanOrEqual(
            base[key] * 0.03 + 0.5,
          );
        }
      }
    }
  });
});
