import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { statusApplies } from "./status";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;

describe("statusApplies", () => {
  it("is true for the latest month with no product", () => {
    expect(statusApplies(dataset, { period: latestPeriod })).toBe(true);
  });

  it("is false for another month", () => {
    expect(statusApplies(dataset, { period: "2026-03" })).toBe(false);
  });

  it("is false when a product is selected", () => {
    expect(
      statusApplies(dataset, { period: latestPeriod, productId: "veltrix" }),
    ).toBe(false);
  });
});
