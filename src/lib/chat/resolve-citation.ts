import type { Citation } from "@/lib/schemas/chat";
import type { Dataset } from "@/lib/schemas/dataset";
import type { Selection } from "@/lib/selection";
import { totals, type Totals } from "@/lib/selectors";
import type { Status } from "@/lib/status";

export type ResolvedCitation = {
  resolved: true;
  name: string;
  period: string;
  values: Totals;
  /** Only for a whole market at the latest period, the one a status describes. */
  status: Status | null;
  selection: Selection;
};

export type UnresolvedCitation = {
  resolved: false;
  reason: string;
  label: string | undefined;
};

/** Matches a citation to the dataset, or says why it can't be. */
export function resolveCitation(
  dataset: Dataset,
  { marketId, regionId, productId, period: cited, label }: Citation,
): ResolvedCitation | UnresolvedCitation {
  const fail = (reason: string): UnresolvedCitation => ({
    resolved: false,
    reason,
    label,
  });
  if (!marketId && !regionId && !productId && !cited)
    return fail("No source given");

  const market = dataset.markets.find((m) => m.id === marketId);
  const region = dataset.regions.find((r) => r.id === regionId);
  const product = dataset.products.find((p) => p.id === productId);
  // An empty id is a bad reference, not a wider one.
  if (marketId !== undefined && !market) return fail(`No market “${marketId}”`);
  if (regionId !== undefined && !region) return fail(`No region “${regionId}”`);
  if (productId !== undefined && !product)
    return fail(`No product “${productId}”`);
  if (market && region && market.regionId !== region.id)
    return fail(`${market.name} isn't in ${region.name}`);

  const { latestPeriod } = dataset.meta;
  const period = cited ?? latestPeriod;
  const node = market ? { marketId, productId } : { regionId, productId };
  const values = totals(dataset, node, period);
  if (!values) return fail(`No data for “${period}”`);

  const place = market?.name ?? region?.name;
  const name = product
    ? place
      ? `${product.name} in ${place}`
      : product.name
    : (place ?? "Portfolio");
  return {
    resolved: true,
    name,
    period,
    values,
    status:
      market && !product && period === latestPeriod ? market.kpis.status : null,
    selection: { ...node, period },
  };
}
