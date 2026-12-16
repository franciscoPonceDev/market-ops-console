import type { Dataset } from "@/lib/schemas/dataset";
import { MODES } from "@/lib/search-params";
import { METRICS } from "@/lib/selectors";
import type { Node } from "@/lib/selectors";

export type RawView = {
  region?: string | null;
  market?: string | null;
  product?: string | null;
  period?: string | null;
  mode?: string | null;
  kpi?: string | null;
};

export type Ignored = { param: keyof RawView; value: string };

export type ViewLevel = "portfolio" | "region" | "market" | "product";

/** Checks URL values against the dataset. Bad values are dropped and reported, never rewritten. */
export function resolveView(
  dataset: Dataset,
  { region, market, product, period, mode, kpi }: RawView,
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
