import type { Dataset } from "@/lib/schemas/dataset";
import { HEAT_METRICS, MODES } from "@/lib/search-params";
import { METRICS } from "@/lib/selectors";
import type { Node } from "@/lib/selectors";

export type RawView = {
  region?: string | null;
  market?: string | null;
  product?: string | null;
  period?: string | null;
  mode?: string | null;
  kpi?: string | null;
  heat?: string | null;
};

export type Ignored = { param: keyof RawView | "compare"; value: string };

export type CompareLevel = "region" | "market";

export const MAX_COMPARED = 5;
const PORTFOLIO_MARKETS = ["us", "ca", "de", "gb"];

export type ViewLevel = "portfolio" | "region" | "market" | "product";

/** Checks URL values against the dataset. Bad values are dropped and reported, never rewritten. */
export function resolveView(
  dataset: Dataset,
  { region, market, product, period, mode, kpi, heat }: RawView,
): { node: Node; level: ViewLevel; period: string; ignored: Ignored[] } {
  const ignored: Ignored[] = [];
  const check = (
    param: keyof RawView,
    value: string | null | undefined,
    known: boolean,
  ) => {
    if (!value) return undefined;
    if (known) return value;
    ignored.push({ param, value });
    return undefined;
  };

  const marketId = check(
    "market",
    market,
    dataset.markets.some((m) => m.id === market),
  );
  const marketRegionId = dataset.markets.find(
    (m) => m.id === marketId,
  )?.regionId;
  const validRegionId = check(
    "region",
    region,
    dataset.regions.some((r) => r.id === region) &&
      (!marketRegionId || marketRegionId === region),
  );
  // A market implies its region, so its own region is redundant and dropped without a note. Another region is named as ignored.
  const regionId = marketId ? undefined : validRegionId;
  const productId = check(
    "product",
    product,
    dataset.products.some((p) => p.id === product),
  );
  const validPeriod = check(
    "period",
    period,
    dataset.meta.periods.some((p) => p === period),
  );
  check(
    "mode",
    mode,
    MODES.some((m) => m === mode),
  );
  check(
    "kpi",
    kpi,
    METRICS.some((m) => m === kpi),
  );
  check(
    "heat",
    heat,
    HEAT_METRICS.some((m) => m === heat),
  );

  const node: Node = {
    ...(marketId ? { marketId } : {}),
    ...(regionId ? { regionId } : {}),
    ...(productId ? { productId } : {}),
  };
  const level: ViewLevel = productId
    ? "product"
    : marketId
      ? "market"
      : regionId
        ? "region"
        : "portfolio";
  return {
    node,
    level,
    period: validPeriod ?? dataset.meta.latestPeriod,
    ignored,
  };
}

/** "Portfolio", "Germany", "Europe", "Veltrix" or "Veltrix in Germany". */
export function nodeName(
  dataset: Dataset,
  { regionId, marketId, productId }: Node,
): string {
  const place =
    dataset.markets.find((m) => m.id === marketId)?.name ??
    dataset.regions.find((r) => r.id === regionId)?.name;
  const product = dataset.products.find((p) => p.id === productId)?.name;
  if (product) return place ? `${product} in ${place}` : product;
  return place ?? "Portfolio";
}

/** What a level compares when the URL doesn't say: the view's own region, or everything. */
function defaultCompare(
  dataset: Dataset,
  { regionId, marketId }: Node,
  level: CompareLevel,
): string[] {
  if (level === "region") return dataset.regions.map((r) => r.id);
  const home =
    regionId ?? dataset.markets.find((m) => m.id === marketId)?.regionId;
  if (!home) return PORTFOLIO_MARKETS;
  const ids = dataset.markets
    .filter((m) => m.regionId === home)
    .map((m) => m.id);
  return marketId ? [marketId, ...ids.filter((id) => id !== marketId)] : ids;
}

/** The regions or markets to compare, never mixed. The first known id in the URL sets the level; `preferred` applies when there is none. */
export function resolveCompare(
  dataset: Dataset,
  node: Node,
  compare: string[] | null | undefined,
  preferred?: CompareLevel,
): { level: CompareLevel; ids: string[]; ignored: Ignored[] } {
  const levelOf = (id: string): CompareLevel | null =>
    dataset.regions.some((r) => r.id === id)
      ? "region"
      : dataset.markets.some((m) => m.id === id)
        ? "market"
        : null;
  const asked = [...new Set(compare?.filter(Boolean))];
  const level =
    asked.map(levelOf).find((l) => l !== null) ??
    preferred ??
    (node.regionId || node.marketId ? "market" : "region");
  const ids = asked
    .filter((id) => levelOf(id) === level)
    .slice(0, MAX_COMPARED);
  return {
    level,
    ids: ids.length
      ? ids
      : defaultCompare(dataset, node, level).slice(0, MAX_COMPARED),
    ignored: asked
      .filter((id) => !ids.includes(id))
      .map((value) => ({ param: "compare", value })),
  };
}
