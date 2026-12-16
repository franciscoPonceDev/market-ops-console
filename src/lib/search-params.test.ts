import { createLoader } from "nuqs";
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

  it("round-trips valid mode and kpi", () => {
    expect(load("?mode=analyst&kpi=attainment")).toMatchObject({
      mode: "analyst",
      kpi: "attainment",
    });
  });
});
