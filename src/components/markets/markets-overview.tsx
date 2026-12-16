import type { Severity } from "@/components/alerts/alert-flag";
import { formatPeriod } from "@/lib/format";
import type { Dataset } from "@/lib/schemas/dataset";
import { totals, type Node } from "@/lib/selectors";
import { statusApplies } from "@/lib/status";
import { StatusNote } from "@/components/dashboard/status-note";
import { RegionCard } from "./region-card";

/** Region cards for the selected month and product; a region selection shows only its own card. */
export function MarketsOverview({
  dataset,
  period,
  node,
  hrefFor,
  flags,
}: {
  dataset: Dataset;
  period: string;
  node: Node;
  hrefFor: (node: Node) => string;
  /** Markets breaching an alert rule. */
  flags?: ReadonlyMap<string, Severity>;
}) {
  const { productId, regionId } = node;
  const showStatus = statusApplies(dataset, { period, productId });
  const regions = dataset.regions.filter(
    (region) => !regionId || region.id === regionId,
  );
  return (
    // Columns follow the space left beside the assistant, not the window width.
    <div className="@container flex flex-col gap-4">
      <p className="text-body text-muted">
        Revenue for {formatPeriod(period)}. Growth is year on year.
      </p>
      <StatusNote dataset={dataset} period={period} productId={productId} />
      <div className="grid gap-4 @min-[52rem]:grid-cols-2">
        {regions.map((region) => (
          <RegionCard
            key={region.id}
            region={region}
            href={
              regionId ? undefined : hrefFor({ regionId: region.id, productId })
            }
            showStatus={showStatus}
            markets={dataset.markets
              .filter((market) => market.regionId === region.id)
              .map((market) => {
                const at = totals(
                  dataset,
                  { marketId: market.id, productId },
                  period,
                );
                return {
                  id: market.id,
                  name: market.name,
                  href: hrefFor({ marketId: market.id, productId }),
                  revenue: at?.actual ?? null,
                  growthPct: at?.yoyPct ?? null,
                  status: market.kpis.status,
                  alert: flags?.get(market.id),
                };
              })}
          />
        ))}
      </div>
    </div>
  );
}
