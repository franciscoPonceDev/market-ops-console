import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { resolveView } from "./resolve-view";

const dataset = DatasetSchema.parse(data);

describe("resolveView kpi", () => {
  it("names an unknown kpi as ignored", () => {
    expect(resolveView(dataset, { kpi: "nope" }).ignored).toEqual([
      { param: "kpi", value: "nope" },
    ]);
  });

  it("accepts each known kpi, and an absent one", () => {
    for (const kpi of [
      "revenue",
      "mom",
      "yoy",
      "attainment",
      null,
      undefined,
    ]) {
      expect(resolveView(dataset, { kpi }).ignored).toEqual([]);
    }
  });
});
