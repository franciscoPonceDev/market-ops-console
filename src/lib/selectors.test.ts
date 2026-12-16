import { describe, expect, it } from "vitest";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import * as select from "./selectors";

const dataset = DatasetSchema.parse(data);

describe("slicePeriods", () => {
  const items = ["2026-01", "2026-02", "2026-03"].map((period) => ({ period }));
  const periods = (from?: string, to?: string) =>
    select.slicePeriods(items, from, to).map((i) => i.period);

  it("keeps an inclusive range, open at either end", () => {
    expect(periods("2026-02", "2026-02")).toEqual(["2026-02"]);
    expect(periods("2026-02")).toEqual(["2026-02", "2026-03"]);
    expect(periods(undefined, "2026-02")).toEqual(["2026-01", "2026-02"]);
    expect(periods()).toHaveLength(3);
  });
});

describe("trend", () => {
  const actualAt = (node: select.Node, period: string) =>
    select.trend(dataset, node).find((p) => p.period === period)?.actual;
  const raw = (match: (r: (typeof data.series)[number]) => boolean) =>
    data.series.filter(match).reduce((sum, r) => sum + r.actual, 0);

  it("sums the whole portfolio per period, oldest first", () => {
    const points = select.trend(dataset, {});
    expect(points.map((p) => p.period)).toEqual(data.meta.periods);
    expect(actualAt({}, "2026-05")).toBe(raw((r) => r.period === "2026-05"));
  });

  it("intersects the node fields", () => {
    expect(actualAt({ marketId: "de", productId: "veltrix" }, "2026-03")).toBe(
      raw(
        (r) =>
          r.marketId === "de" &&
          r.productId === "veltrix" &&
          r.period === "2026-03",
      ),
    );
    expect(select.trend(dataset, { regionId: "apac", marketId: "de" })).toEqual(
      [],
    );
  });
});

describe("totals", () => {
  it("adds sums with MoM, YoY and attainment", () => {
    const points = select.trend(dataset, { marketId: "de" });
    const at = (period: string) => {
      const point = points.find((p) => p.period === period);
      if (!point) throw new Error(`no ${period}`);
      return point;
    };
    const now = at("2026-05");
    const result = select.totals(dataset, { marketId: "de" }, "2026-05");
    expect(result).toMatchObject({ actual: now.actual, units: now.units });
    expect(result?.momPct).toBeCloseTo(
      (now.actual / at("2026-04").actual - 1) * 100,
    );
    expect(result?.yoyPct).toBeCloseTo((now.actual / now.priorYear - 1) * 100);
    expect(result?.attainmentPct).toBeCloseTo(
      (now.actual / now.forecast) * 100,
    );
  });

  it("is null when no rows match", () => {
    expect(select.totals(dataset, { marketId: "zz" }, "2026-05")).toBeNull();
    expect(select.totals(dataset, {}, "2030-01")).toBeNull();
  });

  it("has a null field when there is no base", () => {
    expect(select.totals(dataset, {}, "2024-06")?.momPct).toBeNull();
    const zeroed = {
      ...dataset,
      series: dataset.series.map((r) => ({ ...r, forecast: 0, priorYear: 0 })),
    };
    expect(select.totals(zeroed, {}, "2026-05")).toMatchObject({
      yoyPct: null,
      attainmentPct: null,
    });
  });
});

describe("the dataset story", () => {
  const market = (id: string, period: string) => {
    const result = select.totals(dataset, { marketId: id }, period);
    if (!result) throw new Error(`no totals for ${id}`);
    return result;
  };

  it("shows Germany dipping in March 2026 and recovering in April", () => {
    expect(market("de", "2026-03").momPct).toBeCloseTo(-27.2, 1);
    expect(market("de", "2026-04").momPct).toBeCloseTo(36.8, 1);
  });

  it("computes Spain's attainment as 104.7", () => {
    expect(market("es", "2026-05").attainmentPct).toBeCloseTo(104.7, 1);
  });

  it("stays within rounding of the precomputed kpis", () => {
    for (const { id, kpis } of dataset.markets) {
      const now = market(id, dataset.meta.latestPeriod);
      expect(Math.abs(now.actual - kpis.revenue)).toBeLessThanOrEqual(2);
      expect(
        Math.abs((now.attainmentPct ?? 0) - kpis.forecastAttainmentPct),
      ).toBeLessThan(1.1);
    }
  });

  it("makes every region the sum of its markets", () => {
    for (const region of dataset.regions) {
      for (const period of dataset.meta.periods) {
        const sum = dataset.markets
          .filter((m) => m.regionId === region.id)
          .reduce((total, m) => total + market(m.id, period).actual, 0);
        expect(
          select.totals(dataset, { regionId: region.id }, period)?.actual,
        ).toBe(sum);
      }
    }
  });
});

describe("marketsByStatus", () => {
  const ids = (node: select.Node) => {
    const groups = select.marketsByStatus(dataset, node);
    return Object.fromEntries(
      Object.entries(groups).map(([status, markets]) => [
        status,
        markets.map((m) => m.id).sort(),
      ]),
    );
  };

  it("groups markets by the status in the data", () => {
    expect(ids({})).toEqual({
      at_risk: ["br", "fr", "gb", "it"],
      off_track: ["de", "es"],
      on_track: ["au", "ca", "cn", "in", "jp", "mx", "us"],
    });
  });

  it("scopes by region and market, ignoring product", () => {
    expect(ids({ regionId: "eu", productId: "veltrix" })).toEqual({
      at_risk: ["fr", "gb", "it"],
      off_track: ["de", "es"],
      on_track: [],
    });
    expect(ids({ marketId: "de" }).off_track).toEqual(["de"]);
  });
});

describe("topMovers", () => {
  const movers = (options: Parameters<typeof select.topMovers>[1]) => {
    const { gainers, losers } = select.topMovers(dataset, options);
    return {
      gainers: gainers.map((m) => m.market.id),
      losers: losers.map((m) => m.market.id),
    };
  };

  it("ranks gainers and losers, limited to count", () => {
    expect(movers({ period: "2026-05", metric: "yoy", count: 2 })).toEqual({
      gainers: ["cn", "fr"],
      losers: ["de", "es"],
    });
  });

  it("stays inside the node", () => {
    const { gainers, losers } = movers({
      node: { regionId: "eu" },
      period: "2026-05",
      metric: "yoy",
      count: 10,
    });
    expect(gainers).toEqual(["fr", "gb", "it"]);
    expect(losers).toEqual(["de", "es"]);
  });

  it("breaks ties by id", () => {
    const flat = {
      ...dataset,
      series: dataset.series.map((r) => ({ ...r, actual: 2, priorYear: 1 })),
    };
    const { gainers } = select.topMovers(flat, {
      period: "2026-05",
      metric: "yoy",
      count: 3,
    });
    expect(gainers.map((m) => m.market.id)).toEqual(["au", "br", "ca"]);
  });

  it("leaves out markets with no base", () => {
    expect(movers({ period: "2024-06", metric: "mom", count: 3 })).toEqual({
      gainers: [],
      losers: [],
    });
  });
});

describe("heatMapMatrix", () => {
  const cell = (
    matrix: ReturnType<typeof select.heatMapMatrix>,
    marketId: string,
    period: string,
  ) =>
    matrix.rows.find((r) => r.market.id === marketId)?.values[
      matrix.periods.indexOf(period)
    ];

  it("is market by period, month on month by default", () => {
    const matrix = select.heatMapMatrix(dataset);
    expect(matrix.periods).toEqual(dataset.meta.periods);
    expect(matrix.rows.map((r) => r.market.id)).toEqual(
      dataset.markets.map((m) => m.id),
    );
    expect(cell(matrix, "de", "2026-03")).toBeCloseTo(-27.2, 1);
    expect(cell(matrix, "de", "2024-06")).toBeNull();
  });

  it("takes a metric and a product", () => {
    const matrix = select.heatMapMatrix(dataset, {
      metric: "revenue",
      productId: "veltrix",
    });
    expect(cell(matrix, "us", "2024-06")).toBe(911254);
  });
});

describe("radarSeries", () => {
  const period = "2026-05";
  const radar = (nodes: select.Node[], at = period, from = dataset) =>
    select.radarSeries(from, { nodes, period: at });
  const allMarkets = dataset.markets.map((m) => ({ marketId: m.id }));

  it("returns raw values scaled 0 to 100 among markets", () => {
    const series = radar(allMarkets);
    const revenue = series.map((s) => s.values.revenue);
    expect(Math.max(...revenue.map((v) => v.scaled ?? NaN))).toBe(100);
    expect(Math.min(...revenue.map((v) => v.scaled ?? NaN))).toBe(0);
    expect(series[0]?.values.revenue.raw).toBe(
      select.totals(dataset, allMarkets[0] ?? {}, period)?.actual,
    );
  });

  it("scales one node against all its peers, not just the selection", () => {
    const [alone] = radar([{ marketId: "de" }]);
    const among = radar(allMarkets).find((s) => s.node.marketId === "de");
    expect(alone?.values).toEqual(among?.values);
  });

  it("scales regions against regions", () => {
    const series = radar(dataset.regions.map((r) => ({ regionId: r.id })));
    const scaled = series.map((s) => s.values.revenue.scaled ?? NaN);
    expect(Math.max(...scaled)).toBe(100);
    expect(Math.min(...scaled)).toBe(0);
  });

  it("refuses mixed or empty nodes", () => {
    expect(() => radar([{ regionId: "eu" }, { marketId: "de" }])).toThrow();
    expect(() => radar([{}])).toThrow();
  });

  it("refuses nodes with different products, which would scale apart", () => {
    const veltrix = { marketId: "gb", productId: "veltrix" };
    expect(() =>
      radar([veltrix, { marketId: "gb", productId: "calyx" }]),
    ).toThrow("same product");
    expect(() => radar([veltrix, { marketId: "gb" }])).toThrow("same product");
  });

  it("gives 100 when every peer is equal", () => {
    const flat = {
      ...dataset,
      series: dataset.series.map((r) => ({ ...r, actual: 1, forecast: 1 })),
    };
    const [first] = radar([{ marketId: "de" }], period, flat);
    expect(first?.values.attainment).toEqual({ raw: 100, scaled: 100 });
  });

  it("has share only for markets at the latest period", () => {
    const share = (node: select.Node, at = period) =>
      radar([node], at)[0]?.values.share;
    expect(share({ marketId: "us" })?.raw).toBe(8.8);
    expect(share({ marketId: "us" }, "2026-04")).toEqual({
      raw: null,
      scaled: null,
    });
    expect(share({ regionId: "eu" })).toEqual({ raw: null, scaled: null });
    expect(share({ marketId: "us", productId: "veltrix" })?.raw).toBeNull();
  });
});
