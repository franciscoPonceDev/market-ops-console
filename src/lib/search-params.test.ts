import { createLoader, createSerializer } from "nuqs";
import { describe, expect, it } from "vitest";
import { searchParams } from "./search-params";

const load = createLoader(searchParams);

describe("search params", () => {
  it("falls back to executive and revenue for unknown mode and kpi", () => {
    expect(load("?mode=bogus&kpi=nope")).toMatchObject({
      mode: "executive",
      kpi: "revenue",
    });
    expect(load("")).toMatchObject({ mode: "executive", kpi: "revenue" });
  });

  it("reads compare from a comma list and writes it back", () => {
    expect(load("?compare=de,gb").compare).toEqual(["de", "gb"]);
    expect(load("").compare).toBeNull();
    expect(createSerializer(searchParams)({ compare: ["de", "gb"] })).toBe(
      "?compare=de,gb",
    );
  });

  it("round-trips valid mode and kpi", () => {
    expect(load("?mode=analyst&kpi=attainment")).toMatchObject({
      mode: "analyst",
      kpi: "attainment",
    });
  });
});
