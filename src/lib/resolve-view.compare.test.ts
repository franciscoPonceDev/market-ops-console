import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { resolveCompare } from "./resolve-view";

const dataset = DatasetSchema.parse(data);
const REGIONS = ["na", "eu", "apac", "latam"];
const EUROPE = ["de", "gb", "fr", "it", "es"];

describe("resolveCompare defaults", () => {
  it.each([null, []])("compares the regions in the portfolio (%j)", (raw) => {
    expect(resolveCompare(dataset, {}, raw)).toEqual({
      level: "region",
      ids: REGIONS,
      ignored: [],
    });
  });

  it("compares a region's markets in that region", () => {
    expect(resolveCompare(dataset, { regionId: "eu" }, null)).toEqual({
      level: "market",
      ids: EUROPE,
      ignored: [],
    });
  });

  it("puts the market in view first among its region's markets", () => {
    expect(resolveCompare(dataset, { marketId: "fr" }, null)).toEqual({
      level: "market",
      ids: ["fr", "de", "gb", "it", "es"],
      ignored: [],
    });
  });

  it("starts markets in the portfolio with four, or a given level's defaults", () => {
    expect(resolveCompare(dataset, {}, null, "market").ids).toEqual([
      "us",
      "ca",
      "de",
      "gb",
    ]);
    expect(
      resolveCompare(dataset, { regionId: "eu" }, null, "region").ids,
    ).toEqual(REGIONS);
  });
});

describe("resolveCompare from a link", () => {
  it("keeps the order, without empty items or repeats", () => {
    expect(resolveCompare(dataset, {}, ["gb", "", "de", "gb"])).toEqual({
      level: "market",
      ids: ["gb", "de"],
      ignored: [],
    });
  });

  it("takes the level from the first known id and names the rest", () => {
    expect(resolveCompare(dataset, {}, ["zz", "eu", "de", "na"])).toEqual({
      level: "region",
      ids: ["eu", "na"],
      ignored: [
        { param: "compare", value: "zz" },
        { param: "compare", value: "de" },
      ],
    });
  });

  it("names a sixth id", () => {
    const result = resolveCompare(dataset, {}, ["us", "ca", ...EUROPE]);
    expect(result.ids).toEqual(["us", "ca", "de", "gb", "fr"]);
    expect(result.ignored).toEqual([
      { param: "compare", value: "it" },
      { param: "compare", value: "es" },
    ]);
  });

  it("falls back to the defaults when nothing is known", () => {
    expect(resolveCompare(dataset, {}, ["zz"])).toEqual({
      level: "region",
      ids: REGIONS,
      ignored: [{ param: "compare", value: "zz" }],
    });
  });
});
