import type { BreadcrumbItem } from "@/components/shell/drill-breadcrumb";
import { nodeName } from "@/lib/resolve-view";
import type { Dataset } from "@/lib/schemas/dataset";
import type { Node } from "@/lib/selectors";

/** Portfolio, then the region (a market's own), the market and the product. Ancestors link to their view; the last item is the current one. */
export function breadcrumbItems(
  dataset: Dataset,
  { marketId, regionId, productId }: Node,
  hrefFor: (node: Node) => string,
): BreadcrumbItem[] {
  const placeRegionId = marketId
    ? dataset.markets.find((m) => m.id === marketId)?.regionId
    : regionId;
  const trail: { label: string; node: Node }[] = [
    { label: "Portfolio", node: {} },
  ];
  if (placeRegionId)
    trail.push({
      label: nodeName(dataset, { regionId: placeRegionId }),
      node: { regionId: placeRegionId },
    });
  if (marketId)
    trail.push({
      label: nodeName(dataset, { marketId }),
      node: { marketId },
    });
  if (productId)
    trail.push({
      label:
        dataset.products.find((p) => p.id === productId)?.name ?? productId,
      node: { ...(marketId ? { marketId } : { regionId }), productId },
    });
  return trail.map(({ label, node }, index) =>
    index === trail.length - 1 ? { label } : { label, href: hrefFor(node) },
  );
}
