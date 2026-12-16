import type { Dataset, SeriesRow } from "@/lib/schemas/dataset";
import { changePct, marketsFor, ratioPct, type Node } from "@/lib/selectors";

/** One market, product and month, with its names and changes. */
export type FactRow = SeriesRow & {
  market: string;
  product: string;
  momPct: number | null;
  yoyPct: number | null;
  attainmentPct: number | null;
};

const key = (marketId: string, productId: string, period: string) =>
  `${marketId}|${productId}|${period}`;

export function factRows(dataset: Dataset, node: Node): FactRow[] {
  const markets = new Map(
    marketsFor(dataset, node).map((m) => [m.id, m.name]),
  );
  const products = new Map(dataset.products.map((p) => [p.id, p.name]));
  const actuals = new Map(
    dataset.series.map((r) => [
      key(r.marketId, r.productId, r.period),
      r.actual,
    ]),
  );
  const previous = new Map(
    dataset.meta.periods.map((period, i) => [
      period,
      dataset.meta.periods[i - 1],
    ]),
  );
  return dataset.series.flatMap((row) => {
    const market = markets.get(row.marketId);
    const product = products.get(row.productId);
    if (market === undefined || product === undefined) return [];
    if (node.productId && row.productId !== node.productId) return [];
    const before = previous.get(row.period);
    return [
      {
        ...row,
        market,
        product,
        momPct: changePct(
          row.actual,
          before
            ? actuals.get(key(row.marketId, row.productId, before))
            : undefined,
        ),
        yoyPct: changePct(row.actual, row.priorYear),
        attainmentPct: ratioPct(row.actual, row.forecast),
      },
    ];
  });
}

export function firstIndexOfPeriod(
  rows: { period: string }[],
  period: string,
): number {
  return rows.findIndex((row) => row.period === period);
}
