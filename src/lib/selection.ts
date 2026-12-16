import type { Node } from "@/lib/selectors";

/** What the dashboard is focused on. */
export type Selection = Node & { period: string };

/** The query string for a selection, keeping unrelated params from `search`. */
export function selectionHref(
  { regionId, marketId, productId, period }: Selection,
  search = "",
): string {
  const params = new URLSearchParams(search);
  // A comparison belongs to the view it was picked in.
  params.delete("compare");
  for (const [name, value] of [
    ["region", regionId],
    ["market", marketId],
    ["product", productId],
    ["period", period],
  ] as const) {
    params.delete(name);
    if (value) params.set(name, value);
  }
  return `?${params}`;
}
