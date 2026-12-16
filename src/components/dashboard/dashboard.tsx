"use client";

import { MarketsOverview } from "@/components/markets/markets-overview";
import { DrillBreadcrumb } from "@/components/shell/drill-breadcrumb";
import { formatPeriod } from "@/lib/format";
import { nodeName, resolveView } from "@/lib/resolve-view";
import type { Dataset } from "@/lib/schemas/dataset";
import { useViewParams } from "@/lib/use-view-params";

/** Everything below the header that follows the URL. */
export function Dashboard({ dataset }: { dataset: Dataset }) {
  const [{ region, market, product, period }] = useViewParams();
  const view = resolveView(dataset, { region, market, product, period });
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-title font-semibold text-ink">
        {nodeName(dataset, view.node)}, {formatPeriod(view.period)}
      </h2>
      <DrillBreadcrumb items={[{ label: "Portfolio" }]} />
      <MarketsOverview
        regions={dataset.regions}
        markets={dataset.markets}
        period={view.period}
      />
    </div>
  );
}
