import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { resolveView } from "./resolve-view";

const dataset = DatasetSchema.parse(data);

describe("resolveView heat", () => {
  it("names an unknown heat as ignored, and revenue too", () => {
    expect(resolveView(dataset, { heat: "nope" }).ignored).toEqual([
      { param: "heat", value: "nope" },
    ]);
    expect(resolveView(dataset, { heat: "revenue" }).ignored).toEqual([
      { param: "heat", value: "revenue" },
    ]);
  });

  it("accepts each heat metric, and an absent one", () => {
    for (const heat of ["mom", "yoy", "attainment", null, undefined]) {
      expect(resolveView(dataset, { heat }).ignored).toEqual([]);
    }
  });
});
