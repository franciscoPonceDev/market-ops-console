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

const AXES = ["revenue", "yoy", "attainment", "share"] as const;

type Axis = (typeof AXES)[number];

const levelOf = ({ marketId, regionId }: Node) =>
  marketId ? "market" : regionId ? "region" : null;

function axisValues(
  dataset: Dataset,
  node: Node,
  period: string,
): Record<Axis, number | null> {
  const at = totals(dataset, node, period);
  // Share exists only in `kpis`: per market, all products, latest period.
  const market =
    node.marketId && !node.productId && period === dataset.meta.latestPeriod
      ? dataset.markets.find((m) => m.id === node.marketId)
      : undefined;
  return {
    revenue: at?.actual ?? null,
    yoy: at?.yoyPct ?? null,
    attainment: at?.attainmentPct ?? null,
    share: market?.kpis.sharePct ?? null,
  };
}

function scale(raw: number | null, peers: (number | null)[]): number | null {
  const known = peers.filter((v) => v !== null);
  if (raw === null || known.length === 0) return null;
  const min = Math.min(...known);
  const max = Math.max(...known);
  return max === min ? 100 : ((raw - min) / (max - min)) * 100;
}

/** Each axis is min-max scaled against every peer at the same level. */
export function radarSeries(
  dataset: Dataset,
  { nodes, period }: { nodes: Node[]; period: string },
) {
  const level = nodes[0] ? levelOf(nodes[0]) : null;
  const productId = nodes[0]?.productId;
  if (nodes.some((node) => !level || levelOf(node) !== level)) {
    throw new Error("radar nodes must be all markets or all regions");
  }
  if (nodes.some((node) => node.productId !== productId)) {
    throw new Error("radar nodes must share the same product");
  }
  const peers = (level === "market" ? dataset.markets : dataset.regions).map(
    ({ id }) =>
      axisValues(
        dataset,
        level === "market"
          ? { marketId: id, productId }
          : { regionId: id, productId },
        period,
      ),
  );
  return nodes.map((node) => {
    const own = axisValues(dataset, node, period);
    const values = Object.fromEntries(
      AXES.map((axis) => [
        axis,
        {
          raw: own[axis],
          scaled: scale(
            own[axis],
            peers.map((p) => p[axis]),
          ),
        },
      ]),
    ) as Record<Axis, { raw: number | null; scaled: number | null }>;
    return { node, values };
  });
}
