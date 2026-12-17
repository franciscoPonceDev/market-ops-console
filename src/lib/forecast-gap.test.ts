import { describe, expect, it } from "vitest";
import { forecastGap } from "./forecast-gap";

describe("forecastGap", () => {
  it("says how far ahead of forecast, in whole dollars under $1M", () => {
    expect(forecastGap(1_098_412, 1_000_000, 109.8)).toBe("$98,412 ahead");
  });

  it("says how far behind forecast", () => {
    expect(forecastGap(859_000, 1_000_000, 85.9)).toBe("$141,000 behind");
  });

  it("says on forecast when the shown percentage rounds to 100", () => {
    expect(forecastGap(1_000_040, 1_000_000, 100.004)).toBe("On forecast");
    expect(forecastGap(999_960, 1_000_000, 99.996)).toBe("On forecast");
  });

  it("is silent when there is no percentage", () => {
    expect(forecastGap(5, 0, null)).toBeNull();
  });

  it("never reads $0.00M for a small gap", () => {
    expect(forecastGap(60_500, 60_000, 100.8)).toBe("$500 ahead");
  });

  it("uses millions once the gap passes $1M", () => {
    expect(forecastGap(22_850_000, 21_400_000, 106.8)).toBe("$1.45M ahead");
  });
});
