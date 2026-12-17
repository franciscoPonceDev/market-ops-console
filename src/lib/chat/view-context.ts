import { formatPeriod } from "@/lib/format";
import { nodeName, resolveView, type RawView } from "@/lib/resolve-view";
import type { ViewContext } from "@/lib/schemas/chat";
import type { Dataset } from "@/lib/schemas/dataset";

/** The view the URL params describe. Values the dataset doesn't know are left out. */
export function toViewContext(
  dataset: Dataset,
  { region, market, product, period }: RawView,
): ViewContext {
  const view = resolveView(dataset, { region, market, product, period });
  return { ...view.node, period: view.period };
}

/** "Germany · Mar 2026". */
export function viewContextLabel(
  dataset: Dataset,
  { period, ...node }: ViewContext,
): string {
  return `${nodeName(dataset, node)} · ${formatPeriod(period)}`;
}
