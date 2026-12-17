import { describe, expect, it } from "vitest";
import type { AlertRule } from "@/lib/schemas/alerts";
import type { Dataset } from "@/lib/schemas/dataset";
import { breaches } from "./alerts";

type Figures = { actual: number; forecast?: number; priorYear?: number };

/** One row per market, product and period; anything not given sits on forecast and flat. */
function data(
  figures: Record<string, Figures>,
  { periods = ["2026-05"], products = ["veltrix"] } = {},
) {
  const ids = [
    ...new Set(Object.keys(figures).map((key) => key.split(" ")[0]!)),
  ];
  return {
    meta: { periods, latestPeriod: periods.at(-1) },
    markets: ids.map((id) => ({ id, regionId: id === "us" ? "na" : "eu" })),
    series: ids.flatMap((marketId) =>
      products.flatMap((productId) =>
        periods.map((period) => {
          const given = figures[`${marketId} ${productId} ${period}`] ??
            figures[marketId] ?? { actual: 100 };
          return {
            marketId,
            productId,
            period,
            units: 1,
            forecast: 100,
            priorYear: 100,
            ...given,
          };
        }),
      ),
    ),
  } as unknown as Dataset;
}

const rule: AlertRule = {
  metric: "attainment",
  operator: "below",
  threshold: 95,
  scope: "all",
  severity: "warning",
};

const latest = { period: "2026-05" };

const flagged = (
  dataset: Dataset,
  rules: AlertRule[],
  view: { period: string; productId?: string } = latest,
) => [...breaches(dataset, rules, view).keys()].sort();

describe("breaches", () => {
  const three = data({
    de: { actual: 94 },
    fr: { actual: 95 },
    it: { actual: 96 },
  });

  it("flags only markets strictly past the threshold", () => {
    expect(flagged(three, [rule])).toEqual(["de"]);
    expect(flagged(three, [{ ...rule, operator: "above" }])).toEqual(["it"]);
    expect(breaches(three, [rule], latest).get("de")).toEqual([
      { rule, value: 94 },
    ]);
  });
});

describe("breaches, as shown on screen", () => {
  it("doesn't flag a figure that reads as exactly the threshold", () => {
    const dataset = data({ de: { actual: 94.96 }, fr: { actual: 94.94 } });
    expect(flagged(dataset, [rule])).toEqual(["fr"]);
    expect(breaches(dataset, [rule], latest).get("fr")?.[0]?.value).toBe(94.9);
  });
});

describe("growth rules", () => {
  const growth: AlertRule = { ...rule, metric: "growth", threshold: -5 };

  it("judge growth year on year", () => {
    const dataset = data({
      de: { actual: 90, priorYear: 100 },
      fr: { actual: 90, priorYear: 90 },
    });
    expect(flagged(dataset, [growth])).toEqual(["de"]);
  });

  it("never flag a market with no prior year", () => {
    const dataset = data({ de: { actual: 90, priorYear: 0 } });
    expect(flagged(dataset, [growth])).toEqual([]);
    expect(flagged(dataset, [{ ...growth, operator: "above" }])).toEqual([]);
  });
});

describe("rule scope, month and product", () => {
  const dataset = data({ de: { actual: 90 }, us: { actual: 90 } });

  it("limits a rule to its region or market", () => {
    expect(flagged(dataset, [{ ...rule, scope: "region:eu" }])).toEqual(["de"]);
    expect(flagged(dataset, [{ ...rule, scope: "market:us" }])).toEqual(["us"]);
  });

  it("follows the month and product viewed", () => {
    const two = data(
      {
        "de veltrix 2026-04": { actual: 80 },
        "fr other 2026-05": { actual: 80 },
        de: { actual: 100 },
        fr: { actual: 100 },
      },
      { periods: ["2026-04", "2026-05"], products: ["veltrix", "other"] },
    );
    expect(
      flagged(two, [rule], { period: "2026-04", productId: "veltrix" }),
    ).toEqual(["de"]);
    expect(flagged(two, [rule], { ...latest, productId: "other" })).toEqual([
      "fr",
    ]);
    expect(flagged(two, [rule], { ...latest, productId: "veltrix" })).toEqual(
      [],
    );
  });
});

describe("several breaches", () => {
  it("lists critical first", () => {
    const dataset = data({ de: { actual: 80 } });
    const critical: AlertRule = {
      ...rule,
      threshold: 85,
      severity: "critical",
    };
    expect(
      breaches(dataset, [rule, critical], latest)
        .get("de")
        ?.map((breach) => breach.rule.severity),
    ).toEqual(["critical", "warning"]);
  });
});
