import { RevenueChart } from "@/components/charts/revenue-chart";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { KpiTile } from "@/components/ui/kpi-tile";
import { forecastGap } from "@/lib/forecast-gap";
import { anomaliesFor } from "@/lib/anomalies";
import {
  formatChange,
  formatCompact,
  formatPercent,
  formatRevenue,
} from "@/lib/format";
import { nodeName } from "@/lib/resolve-view";
import type { Dataset } from "@/lib/schemas/dataset";
import type { Mode } from "@/lib/search-params";
import { marketsByStatus, totals, trend, type Node } from "@/lib/selectors";
import { statusApplies } from "@/lib/status";
import { TopMovers } from "./top-movers";

/** "4 at risk, 2 off track", leaving out a zero part; "All on track" when there is none. */
function attentionDetail(atRisk: number, offTrack: number): string {
  const parts = [
    atRisk ? `${atRisk} at risk` : null,
    offTrack ? `${offTrack} off track` : null,
  ].filter((part) => part !== null);
  return parts.length ? parts.join(", ") : "All on track";
}

/** Figures for the selected view and month, richer in Analyst. */
export function HealthHeader({
  dataset,
  node,
  period,
  mode,
  hrefFor,
  onSelectPeriod,
  tintKey,
  risks,
}: {
  dataset: Dataset;
  node: Node;
  period: string;
  mode: Mode;
  hrefFor: (node: Node) => string;
  onSelectPeriod: (period: string) => void;
  /** Tints a tile whose value changed along with this; see KpiTile. */
  tintKey?: number;
  /** Sits between the key figures and the chart. */
  risks?: ReactNode;
}) {
  const at = totals(dataset, node, period);
  const showStatus = statusApplies(dataset, {
    period,
    productId: node.productId,
  });
  const market = dataset.markets.find((m) => m.id === node.marketId);
  const groups =
    !node.marketId && showStatus ? marketsByStatus(dataset, node) : null;
  const analyst = mode === "analyst";

  // The strip draws its dividers as 1px gaps over the line colour, so every row must fill its columns.
  const headline = 2 + (groups ? 1 : 0);
  const oddThird = headline === 3 ? "col-span-2 @min-[36rem]:col-span-1" : "";

  return (
    <div className="@container flex flex-col gap-4">
      <ErrorBoundary>
        <div className="flex flex-col gap-px overflow-hidden rounded-card border border-line bg-line">
          <div
            className={cn(
              "grid grid-cols-2 gap-px",
              headline === 3 && "@min-[36rem]:grid-cols-3",
            )}
          >
            <KpiTile
              tintKey={tintKey}
              label="Revenue"
              value={at ? formatRevenue(at.actual) : "–"}
              change={`YoY ${formatChange(at?.yoyPct ?? null)}`}
              status={showStatus ? market?.kpis.status : undefined}
            />
            <KpiTile
              tintKey={tintKey}
              label="Vs forecast"
              change={
                at
                  ? (forecastGap(at.actual, at.forecast, at.attainmentPct) ??
                    undefined)
                  : undefined
              }
              value={
                at?.attainmentPct == null
                  ? "–"
                  : formatPercent(at.attainmentPct)
              }
            />
            {groups ? (
              <KpiTile
                className={oddThird}
                tintKey={tintKey}
                label="Markets needing attention"
                value={`${groups.at_risk.length + groups.off_track.length} of ${
                  groups.on_track.length +
                  groups.at_risk.length +
                  groups.off_track.length
                }`}
                change={attentionDetail(
                  groups.at_risk.length,
                  groups.off_track.length,
                )}
              />
            ) : null}
          </div>
          {analyst ? (
            <div className="grid grid-cols-2 gap-px @min-[44rem]:grid-cols-4">
              <KpiTile
                tintKey={tintKey}
                label="MoM"
                value={formatChange(at?.momPct ?? null)}
              />
              <KpiTile
                tintKey={tintKey}
                label="Units"
                value={at ? formatCompact(at.units) : "–"}
              />
              <KpiTile
                tintKey={tintKey}
                label="Forecast"
                value={at ? formatRevenue(at.forecast) : "–"}
              />
              <KpiTile
                tintKey={tintKey}
                label="Prior year"
                value={at ? formatRevenue(at.priorYear) : "–"}
              />
            </div>
          ) : null}
        </div>
      </ErrorBoundary>
      {risks}
      <ErrorBoundary title="Revenue chart" titleId="revenue-chart-error">
        <div className="rounded-card border border-line bg-surface px-(--card-inset) py-4">
          <RevenueChart
            label={`Revenue, ${nodeName(dataset, node)}`}
            points={trend(dataset, node)}
            anomalies={anomaliesFor(dataset, node)}
            selected={period}
            onSelect={onSelectPeriod}
          />
        </div>
      </ErrorBoundary>
      <ErrorBoundary title="Top movers" titleId="top-movers-error">
        <TopMovers
          dataset={dataset}
          node={node}
          period={period}
          mode={mode}
          hrefFor={hrefFor}
        />
      </ErrorBoundary>
    </div>
  );
}
