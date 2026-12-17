import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { toViewContext, viewContextLabel } from "./view-context";

const dataset = DatasetSchema.parse(data);

describe("toViewContext", () => {
  it("takes the place, product and month from the view", () => {
    expect(
      toViewContext(dataset, {
        market: "de",
        product: "veltrix",
        period: "2026-03",
      }),
    ).toEqual({ marketId: "de", productId: "veltrix", period: "2026-03" });
  });

  it("uses the latest month when the view has none", () => {
    expect(toViewContext(dataset, { region: "eu" })).toEqual({
      regionId: "eu",
      period: "2026-05",
    });
  });

  it("never includes a value the dataset doesn't know", () => {
    expect(toViewContext(dataset, { market: "zz", period: "1999-01" })).toEqual(
      { period: "2026-05" },
    );
  });
});

describe("viewContextLabel", () => {
  it.each([
    [{ period: "2026-05" }, "Portfolio · May 2026"],
    [{ marketId: "de", period: "2026-03" }, "Germany · Mar 2026"],
    [
      { marketId: "de", productId: "veltrix", period: "2026-03" },
      "Veltrix in Germany · Mar 2026",
    ],
  ])("names %o", (context, label) => {
    expect(viewContextLabel(dataset, context)).toBe(label);
  });
});
