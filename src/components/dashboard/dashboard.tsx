"use client";

import { createSerializer } from "nuqs";
import { MarketsOverview } from "@/components/markets/markets-overview";
import { ProductsTable } from "@/components/markets/products-table";
import { DrillBreadcrumb } from "@/components/shell/drill-breadcrumb";
import { formatPeriod } from "@/lib/format";
import { nodeName, resolveView } from "@/lib/resolve-view";
import type { Dataset } from "@/lib/schemas/dataset";
import { searchParams } from "@/lib/search-params";
import { selectionHref } from "@/lib/selection";
import type { Node } from "@/lib/selectors";
import { useViewParams } from "@/lib/use-view-params";
import { breadcrumbItems } from "./breadcrumb-items";

const serializeDisplay = createSerializer({
  mode: searchParams.mode,
  kpi: searchParams.kpi,
});

/** Everything below the header that follows the URL. */
export function Dashboard({ dataset }: { dataset: Dataset }) {
  const [{ region, market, product, period, mode, kpi }] = useViewParams();
  const view = resolveView(dataset, { region, market, product, period });
  // Links carry the period always, and a mode or kpi only when it isn't the default.
  const display = serializeDisplay({ mode, kpi });
  const hrefFor = (node: Node) =>
    selectionHref({ ...node, period: view.period }, display);
  const { marketId, productId } = view.node;
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-title font-semibold text-ink">
        {nodeName(dataset, view.node)}, {formatPeriod(view.period)}
      </h2>
      {view.ignored.length > 0 ? (
        <p className="text-body text-muted">
          Ignored from this link:{" "}
          {view.ignored
            .map(({ param, value }) => `${param} “${value}”`)
            .join(", ")}
          .
        </p>
      ) : null}
      <DrillBreadcrumb items={breadcrumbItems(dataset, view.node, hrefFor)} />
      {marketId ? (
        <ProductsTable
          dataset={dataset}
          marketId={marketId}
          period={view.period}
          selectedProductId={productId}
          hrefFor={hrefFor}
        />
      ) : (
        <MarketsOverview
          dataset={dataset}
          period={view.period}
          node={view.node}
          hrefFor={hrefFor}
        />
      )}
    </div>
  );
}
