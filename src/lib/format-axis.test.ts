import { describe, expect, it } from "vitest";
import { formatAxisRevenue } from "./format";

describe("formatAxisRevenue", () => {
  it.each([
    [26_000_000, "$26M"],
    [6_500_000, "$6.5M"],
    [750_000, "$750K"],
    [0, "$0"],
    [1_000_000, "$1M"],
    [19_500_000, "$19.5M"],
    [1_250_000, "$1.25M"],
    [85_000, "$85K"],
    [500, "$500"],
  ])("%d reads %s", (amount, text) => {
    expect(formatAxisRevenue(amount)).toBe(text);
  });

  it("keeps a true minus and no negative zero", () => {
    expect(formatAxisRevenue(-1_500_000)).toBe("−$1.5M");
    expect(formatAxisRevenue(-0)).toBe("$0");
  });

  it("shows up to two decimals where they tell ticks apart", () => {
    expect(formatAxisRevenue(1_000_000)).not.toBe(formatAxisRevenue(1_250_000));
    expect(formatAxisRevenue(1_250_000)).not.toBe(formatAxisRevenue(1_500_000));
  });
});
