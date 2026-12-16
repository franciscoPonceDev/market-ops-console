import type { Dataset, Market, SeriesRow } from "@/lib/schemas/dataset";
import type { Status } from "@/lib/status";

export function slicePeriods<T extends { period: string }>(
  items: T[],
  from?: string,
  to?: string,
): T[] {
  return items.filter(
    ({ period }) => (!from || period >= from) && (!to || period <= to),
  );
}

/** A slice of the portfolio. Fields intersect; an empty node is everything. */
export type Node = {
  regionId?: string;
  marketId?: string;
  productId?: string;
};

export type Sums = Pick<
  SeriesRow,
  "actual" | "forecast" | "units" | "priorYear"
>;

function rowsFor(dataset: Dataset, node: Node): SeriesRow[] {
  const marketIds = new Set(marketsFor(dataset, node).map((m) => m.id));
  return dataset.series.filter(
    (row) =>
      marketIds.has(row.marketId) &&
      (!node.productId || row.productId === node.productId),
  );
}

export function trend(
  dataset: Dataset,
  node: Node,
): (Sums & { period: string })[] {
  const byPeriod = new Map<string, Sums>();
  for (const row of rowsFor(dataset, node)) {
    const sum = byPeriod.get(row.period);
    byPeriod.set(row.period, {
      actual: (sum?.actual ?? 0) + row.actual,
      forecast: (sum?.forecast ?? 0) + row.forecast,
      units: (sum?.units ?? 0) + row.units,
      priorYear: (sum?.priorYear ?? 0) + row.priorYear,
    });
  }
  return dataset.meta.periods.flatMap((period) => {
    const sum = byPeriod.get(period);
    return sum ? [{ period, ...sum }] : [];
  });
}

export type Totals = Sums & {
  momPct: number | null;
  yoyPct: number | null;
  attainmentPct: number | null;
};

const ratioPct = (value: number, base: number | undefined) =>
  base ? (value / base) * 100 : null;

const changePct = (value: number, base: number | undefined) =>
  base ? (value / base - 1) * 100 : null;

// The schema guarantees a complete series, so a matching node has every period.
function totalsAt(
  points: (Sums & { period: string })[],
  index: number,
): Totals | null {
  const point = points[index];
  if (!point) return null;
  const { actual, forecast, units, priorYear } = point;
  return {
    actual,
    forecast,
    units,
    priorYear,
    momPct: changePct(actual, points[index - 1]?.actual),
    yoyPct: changePct(actual, priorYear),
    attainmentPct: ratioPct(actual, forecast),
  };
}

export function totals(
  dataset: Dataset,
  node: Node,
  period: string,
): Totals | null {
  const points = trend(dataset, node);
  return totalsAt(
    points,
    points.findIndex((p) => p.period === period),
  );
}

function marketsFor(dataset: Dataset, { regionId, marketId }: Node): Market[] {
  return dataset.markets.filter(
    (m) =>
      (!regionId || m.regionId === regionId) &&
      (!marketId || m.id === marketId),
  );
}

/** Reads `kpis.status`; a status is never derived, and regions have none. */
export function marketsByStatus(
  dataset: Dataset,
  node: Node,
): Record<Status, Market[]> {
  const groups: Record<Status, Market[]> = {
    on_track: [],
    at_risk: [],
    off_track: [],
  };
  for (const market of marketsFor(dataset, node)) {
    groups[market.kpis.status].push(market);
  }
  return groups;
}

export type Metric = "revenue" | "mom" | "yoy" | "attainment";

const METRIC_KEY = {
  revenue: "actual",
  mom: "momPct",
  yoy: "yoyPct",
  attainment: "attainmentPct",
} as const satisfies Record<Metric, keyof Totals>;

export function topMovers(
  dataset: Dataset,
  {
    node = {},
    period,
    metric,
    count,
  }: { node?: Node; period: string; metric: "mom" | "yoy"; count: number },
) {
  const ranked = marketsFor(dataset, node).flatMap((market) => {
    const at = totals(dataset, { ...node, marketId: market.id }, period);
    const value = at?.[METRIC_KEY[metric]];
    return value == null ? [] : [{ market, value }];
  });
  const byId = (a: (typeof ranked)[number], b: (typeof ranked)[number]) =>
    a.market.id.localeCompare(b.market.id);
  return {
    gainers: ranked
      .filter((m) => m.value > 0)
      .sort((a, b) => b.value - a.value || byId(a, b))
      .slice(0, count),
    losers: ranked
      .filter((m) => m.value < 0)
      .sort((a, b) => a.value - b.value || byId(a, b))
      .slice(0, count),
  };
}

export function heatMapMatrix(
  dataset: Dataset,
  { metric = "mom", productId }: { metric?: Metric; productId?: string } = {},
) {
  const { periods } = dataset.meta;
  return {
    periods,
    rows: dataset.markets.map((market) => {
      const points = trend(dataset, { marketId: market.id, productId });
      return {
        market,
        values: periods.map(
          (_, i) => totalsAt(points, i)?.[METRIC_KEY[metric]] ?? null,
        ),
      };
    }),
  };
}
