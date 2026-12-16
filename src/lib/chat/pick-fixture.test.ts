import { describe, expect, it } from "vitest";
import { pickFixture } from "./pick-fixture";
import { SUGGESTIONS } from "./suggestions";

describe("suggested questions", () => {
  it("each reach their intended fixture", () => {
    expect(SUGGESTIONS.map((q) => [q, pickFixture(q).id])).toEqual([
      ["Which markets are at risk this quarter, and why?", "at-risk"],
      ["Why did Germany's revenue dip in March 2026?", "germany-dip"],
      [
        "Compare APAC and Europe on growth and forecast attainment",
        "apac-vs-europe",
      ],
      ["What's driving the portfolio's forecast miss?", "forecast-miss"],
      ["Will sales grow next year?", "next-year"],
      ["Force error (demo)", "error"],
    ]);
  });
});

describe("pickFixture", () => {
  it("falls back to the default for anything else", () => {
    expect(pickFixture("What's the weather?").id).toBe("default");
  });
});
