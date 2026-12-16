import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import * as select from "./selectors";

const dataset = DatasetSchema.parse(data);

describe("slicePeriods", () => {
  const items = ["2026-01", "2026-02", "2026-03"].map((period) => ({ period }));
  const periods = (from?: string, to?: string) =>
    select.slicePeriods(items, from, to).map((i) => i.period);

  it("keeps an inclusive range, open at either end", () => {
    expect(periods("2026-02", "2026-02")).toEqual(["2026-02"]);
    expect(periods("2026-02")).toEqual(["2026-02", "2026-03"]);
    expect(periods(undefined, "2026-02")).toEqual(["2026-01", "2026-02"]);
    expect(periods()).toHaveLength(3);
  });
});
