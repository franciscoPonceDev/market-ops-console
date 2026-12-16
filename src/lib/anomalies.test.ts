import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { anomaliesFor } from "./anomalies";

const dataset = DatasetSchema.parse(data);
const dip = {
  period: "2026-03",
  type: "dip",
  text: "Germany: Revenue fell 27% versus the prior month.",
};

describe("anomaliesFor", () => {
  it.each([
    ["Germany", { marketId: "de" }, [dip]],
    ["Europe", { regionId: "eu" }, [dip]],
    ["the portfolio", {}, [dip]],
    ["North America", { regionId: "na" }, []],
    [
      "a product, as notes describe whole markets",
      { marketId: "de", productId: "veltrix" },
      [],
    ],
  ])("for %s", (_name, node, expected) => {
    expect(anomaliesFor(dataset, node)).toEqual(expected);
  });
});
