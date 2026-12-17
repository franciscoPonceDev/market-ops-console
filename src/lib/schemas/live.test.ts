import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { liveUpdate } from "@/lib/live/generate";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { liveUpdateSchema } from "./live";

const dataset = DatasetSchema.parse(data);
const schema = liveUpdateSchema(dataset);
const valid = liveUpdate(dataset, 4);

const withRows = (rows: unknown[]) => ({ ...valid, rows });
const [first, second, ...rest] = valid.rows;

describe("liveUpdateSchema", () => {
  it("accepts a generated update", () => {
    expect(schema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["another month", { ...valid, period: "2026-04" }],
    [
      "an unknown market",
      withRows([{ ...first, marketId: "zz" }, ...rest, second]),
    ],
    [
      "an unknown product",
      withRows([{ ...first, productId: "zz" }, ...rest, second]),
    ],
    ["a missing row", withRows([first, ...rest])],
    ["a duplicate row", withRows([first, first, ...rest])],
    [
      "a non-number figure",
      withRows([{ ...first, actual: "12" }, second, ...rest]),
    ],
    ["a missing tick", { period: valid.period, rows: valid.rows }],
    ["a fractional tick", { ...valid, tick: 1.5 }],
  ])("rejects %s", (_, update) => {
    expect(schema.safeParse(update).success).toBe(false);
  });
});
