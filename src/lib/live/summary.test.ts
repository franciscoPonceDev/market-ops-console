import { describe, expect, it } from "vitest";
import type { AlertRule } from "@/lib/schemas/alerts";
import type { Dataset } from "@/lib/schemas/dataset";
import { summariseLive } from "./summary";

type Figures = { actual: number; forecast?: number; priorYear?: number };

const REGIONS: Record<string, string> = { japan: "apac" };

/** One row per market and product, forecast and prior year at 100 unless given. */
function data(figures: Record<string, Figures>, products = ["veltrix"]) {
  const ids = [
    ...new Set(Object.keys(figures).map((key) => key.split(" ")[0] ?? "")),
  ];
  return {
    meta: { periods: ["2026-05"], latestPeriod: "2026-05" },
    markets: ids.map((id) => ({
      id,
      name: id.charAt(0).toUpperCase() + id.slice(1),
      regionId: REGIONS[id] ?? "latam",
    })),
    series: ids.flatMap((marketId) =>
      products.map((productId) => ({
        marketId,
        productId,
        period: "2026-05",
        units: 1,
        forecast: 100,
        priorYear: 100,
        ...(figures[`${marketId} ${productId}`] ??
          figures[marketId] ?? { actual: 100 }),
      })),
    ),
  } as unknown as Dataset;
}

const everything = {};
const noRules: AlertRule[] = [];
const below95: AlertRule = {
  metric: "attainment",
  operator: "below",
  threshold: 95,
  scope: "all",
  severity: "warning",
};

describe("summariseLive", () => {
  it("says nothing when nothing meaningful changed", () => {
    const before = data({ brazil: { actual: 98 }, japan: { actual: 102 } });
    const after = data({ brazil: { actual: 98.5 }, japan: { actual: 101.5 } });
    expect(summariseLive(before, after, everything, noRules)).toBeNull();
  });

  it("names a market that crossed 100% of forecast, in either direction", () => {
    const before = data({ brazil: { actual: 99 }, japan: { actual: 101 } });
    const after = data({ brazil: { actual: 101 }, japan: { actual: 99 } });
    expect(summariseLive(before, after, everything, noRules)).toBe(
      "May 2026: Brazil is now above forecast. Japan is now below forecast.",
    );
  });

  it.each([
    [101, 100, null],
    [100, 99, "May 2026: Brazil is now below forecast."],
    [100, 101, "May 2026: Brazil is now above forecast."],
    [100, 98, "May 2026: Brazil is now below forecast."],
  ])("from %s to %s on forecast says %s", (was, now, said) => {
    // A large steady market keeps the view's revenue from moving.
    const at = (actual: number) =>
      data({
        brazil: { actual },
        peru: { actual: 1e9, forecast: 1e9 },
      });
    expect(summariseLive(at(was), at(now), everything, noRules)).toBe(said);
  });

  it("judges a crossing on the figures as rounded on screen", () => {
    const shown = data({ brazil: { actual: 99.96 } });
    const alsoShown = data({ brazil: { actual: 100.04 } });
    const above = data({ brazil: { actual: 100.06 } });
    expect(summariseLive(shown, alsoShown, everything, noRules)).toBeNull();
    expect(summariseLive(shown, above, everything, noRules)).toBe(
      "May 2026: Brazil is now above forecast.",
    );
  });

  it("names a market that started or stopped breaching a rule", () => {
    const before = data({ brazil: { actual: 96 }, japan: { actual: 94 } });
    const after = data({ brazil: { actual: 94 }, japan: { actual: 96 } });
    expect(summariseLive(before, after, everything, [below95])).toBe(
      "May 2026: Brazil now breaches an alert rule. Japan no longer breaches an alert rule.",
    );
  });

  it("stays quiet about a market that keeps breaching", () => {
    const before = data({ brazil: { actual: 94 } });
    const after = data({ brazil: { actual: 94.5 } });
    expect(summariseLive(before, after, everything, [below95])).toBeNull();
  });

  it("says how far the view's revenue moved, from 1%, without an amount that the next tick would outdate", () => {
    const at = (amount: number) =>
      data({ brazil: { actual: amount }, japan: { actual: amount } });
    expect(
      summariseLive(at(1_000_000), at(1_010_000), everything, noRules),
    ).toBe("May 2026: Revenue is up 1.0%.");
    expect(summariseLive(at(1_000_000), at(990_000), everything, noRules)).toBe(
      "May 2026: Revenue is down 1.0%.",
    );
    expect(
      summariseLive(at(1_000_000), at(1_009_000), everything, noRules),
    ).toBeNull();
  });

  describe("for the view", () => {
    const before = data({ brazil: { actual: 99 }, japan: { actual: 100 } });
    const after = data({ brazil: { actual: 101 }, japan: { actual: 100 } });

    it("covers only the markets in view", () => {
      expect(
        summariseLive(before, after, { regionId: "apac" }, noRules),
      ).toBeNull();
      expect(
        summariseLive(before, after, { marketId: "japan" }, noRules),
      ).toBeNull();
      expect(
        summariseLive(before, after, { regionId: "latam" }, noRules),
      ).toContain("May 2026: Brazil is now above forecast.");
    });

    it("respects the product", () => {
      const products = ["veltrix", "nuvora"];
      const was = data(
        { "brazil veltrix": { actual: 99 }, "brazil nuvora": { actual: 100 } },
        products,
      );
      const now = data(
        { "brazil veltrix": { actual: 101 }, "brazil nuvora": { actual: 100 } },
        products,
      );
      expect(
        summariseLive(was, now, { productId: "nuvora" }, noRules),
      ).toBeNull();
      expect(
        summariseLive(was, now, { productId: "veltrix" }, noRules),
      ).toContain("May 2026: Brazil is now above forecast.");
    });

    it("names three at most, then how many more", () => {
      const ids = ["brazil", "chile", "mexico", "peru", "japan"];
      const at = (actual: number) =>
        data(Object.fromEntries(ids.map((id) => [id, { actual }])));
      expect(summariseLive(at(99), at(101), everything, noRules)).toContain(
        "May 2026: Brazil, Chile, Mexico and 2 more are now above forecast.",
      );
    });
  });
});
