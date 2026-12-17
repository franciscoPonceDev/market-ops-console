import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { liveUpdate } from "./generate";
import { overlayLive } from "./overlay";

const dataset = DatasetSchema.parse(data);
const update = liveUpdate(dataset, 9);

describe("overlayLive", () => {
  it("changes only actual and units in the latest month", () => {
    const live = overlayLive(dataset, update);
    const figures = new Map(
      update.rows.map((row) => [`${row.marketId} ${row.productId}`, row]),
    );
    expect(live.series).toHaveLength(dataset.series.length);
    dataset.series.forEach((before, index) => {
      const after = live.series[index];
      if (before.period !== dataset.meta.latestPeriod) {
        expect(after).toEqual(before);
        return;
      }
      const row = figures.get(`${before.marketId} ${before.productId}`);
      expect(after).toEqual({
        ...before,
        actual: row?.actual,
        units: row?.units,
      });
    });
    expect({ ...live, series: [] }).toEqual({ ...dataset, series: [] });
  });

  it("leaves the original dataset untouched", () => {
    const copy = structuredClone(dataset);
    const live = overlayLive(dataset, update);
    expect(live).not.toBe(dataset);
    expect(live.series).not.toBe(dataset.series);
    expect(dataset).toEqual(copy);
  });
});
