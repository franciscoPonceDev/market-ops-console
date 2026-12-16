import type { Dataset, SeriesRow } from "@/lib/schemas/dataset";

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
  const inRegion = new Set(
    dataset.markets
      .filter((m) => !node.regionId || m.regionId === node.regionId)
      .map((m) => m.id),
  );
  return dataset.series.filter(
    (row) =>
      inRegion.has(row.marketId) &&
      (!node.marketId || row.marketId === node.marketId) &&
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
