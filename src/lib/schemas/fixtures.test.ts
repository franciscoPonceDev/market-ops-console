import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import fixtures from "@/data/fixtures.json";
import { FixturesSchema } from "./chat";
import { DatasetSchema } from "./dataset";

describe("FixturesSchema", () => {
  it("parses the real fixtures", () => {
    const parsed = FixturesSchema.parse(fixtures);
    expect(parsed.fixtures).toHaveLength(7);
    expect(parsed.default.kind).toBe("low_confidence");
  });

  it("requires a message on an error fixture", () => {
    const copy = structuredClone(fixtures);
    for (const fixture of copy.fixtures) delete fixture.error;
    expect(FixturesSchema.safeParse(copy).success).toBe(false);
  });

  it("only cites ids and periods that exist in the dataset", () => {
    const dataset = DatasetSchema.parse(data);
    const parsed = FixturesSchema.parse(fixtures);
    const ids = (items: { id: string }[]) => items.map((item) => item.id);
    const citations = [parsed.default, ...parsed.fixtures].flatMap(
      (f) => f.answer.citations,
    );
    expect(citations.length).toBeGreaterThan(0);
    for (const c of citations) {
      if (c.marketId) expect(ids(dataset.markets)).toContain(c.marketId);
      if (c.regionId) expect(ids(dataset.regions)).toContain(c.regionId);
      if (c.productId) expect(ids(dataset.products)).toContain(c.productId);
      if (c.period) expect(dataset.meta.periods).toContain(c.period);
    }
  });
});
