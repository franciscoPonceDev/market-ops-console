import { nodeName, resolveView } from "@/lib/resolve-view";
import type { Dataset } from "@/lib/schemas/dataset";
import { selectionHref } from "@/lib/selection";
import type { Node } from "@/lib/selectors";

export type PlaceItem = {
  id: string;
  label: string;
  /** Also found by these, besides the label. */
  keywords: string[];
  node: Node;
};

/** The view the query string describes, checked against the dataset. */
function viewOf(dataset: Dataset, search: string) {
  const params = new URLSearchParams(search);
  return resolveView(dataset, {
    region: params.get("region"),
    market: params.get("market"),
    product: params.get("product"),
    period: params.get("period"),
  });
}

/** Everywhere the palette can go. A product stays in the region or market in view; a region or market drops the product. */
export function placeItems(dataset: Dataset, search: string): PlaceItem[] {
  const { marketId, regionId } = viewOf(dataset, search).node;
  const place = marketId ? { marketId } : regionId ? { regionId } : {};
  const at = (id: string, node: Node, keywords: string[] = []) => ({
    id,
    label: nodeName(dataset, node),
    keywords,
    node,
  });
  return [
    at("portfolio", {}),
    ...dataset.regions.map((r) => at(`region:${r.id}`, { regionId: r.id })),
    ...dataset.markets.map((m) =>
      at(`market:${m.id}`, { marketId: m.id }, [
        m.iso2,
        m.iso3,
        nodeName(dataset, { regionId: m.regionId }),
      ]),
    ),
    ...dataset.products.map((p) =>
      at(`product:${p.id}`, { ...place, productId: p.id }),
    ),
  ];
}

/** Where an item leads from `search`. The period is written only if the URL already has one, so picking the current place changes nothing. */
export function placeHref(
  dataset: Dataset,
  node: Node,
  search: string,
): string {
  const period = new URLSearchParams(search).has("period")
    ? viewOf(dataset, search).period
    : "";
  return selectionHref({ ...node, period }, search);
}

/** Lower is better: the whole label, a whole keyword, the start, the start of a word, anywhere. */
function rank({ label, keywords }: PlaceItem, query: string): number | null {
  const texts = [label, ...keywords].map((text) => text.toLowerCase());
  const [name = ""] = texts;
  if (name === query) return 0;
  if (texts.includes(query)) return 1;
  if (name.startsWith(query)) return 2;
  if (texts.some((t) => t.split(" ").some((word) => word.startsWith(query))))
    return 3;
  return texts.some((t) => t.includes(query)) ? 4 : null;
}

/** The items matching `query`, best first; all of them when it is blank. */
export function filterPlaces(items: PlaceItem[], query: string): PlaceItem[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return items;
  return items
    .flatMap((item) => {
      const score = rank(item, wanted);
      return score === null ? [] : [{ item, score }];
    })
    .sort((a, b) => a.score - b.score)
    .map(({ item }) => item);
}
