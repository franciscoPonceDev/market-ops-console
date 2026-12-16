import type { Dataset, SeriesRow } from "@/lib/schemas/dataset";
import {
  changePct,
  ratioPct,
  rowsFor,
  type Node,
  type Totals,
} from "@/lib/selectors";

/** One market, product and month, with its names and changes. */
export type FactRow = SeriesRow & Totals & { market: string; product: string };

const key = (marketId: string, productId: string, period: string) =>
  `${marketId}|${productId}|${period}`;

/** Newest month first, then by market and product name. Sorting the table keeps this order between equal rows. */
export function factRows(dataset: Dataset, node: Node): FactRow[] {
  const markets = new Map(dataset.markets.map((m) => [m.id, m.name]));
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
  return rowsFor(dataset, node)
    .map((row) => {
      const before = previous.get(row.period);
      return {
        ...row,
        market: markets.get(row.marketId) ?? row.marketId,
        product: products.get(row.productId) ?? row.productId,
        momPct: changePct(
          row.actual,
          before
            ? actuals.get(key(row.marketId, row.productId, before))
            : undefined,
        ),
        yoyPct: changePct(row.actual, row.priorYear),
        attainmentPct: ratioPct(row.actual, row.forecast),
      };
    })
    .sort(
      (a, b) =>
        b.period.localeCompare(a.period) ||
        a.market.localeCompare(b.market) ||
        a.product.localeCompare(b.product),
    );
}

export function firstIndexOfPeriod(
  rows: { period: string }[],
  period: string,
): number {
  return rows.findIndex((row) => row.period === period);
}
