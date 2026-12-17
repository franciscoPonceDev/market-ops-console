import { RevenueChart } from "@/components/charts/revenue-chart";
import { KpiTile } from "@/components/ui/kpi-tile";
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
}: {
  dataset: Dataset;
  node: Node;
  period: string;
  mode: Mode;
  hrefFor: (node: Node) => string;
  onSelectPeriod: (period: string) => void;
  /** Tints a tile whose value changed along with this; see KpiTile. */
  tintKey?: number;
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

  return (
    <div className="@container flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-3">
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
          value={
            at?.attainmentPct == null ? "–" : formatPercent(at.attainmentPct)
          }
        />
        {groups ? (
          <KpiTile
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
        {analyst ? (
          <>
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
          </>
        ) : null}
      </div>
      <div className="rounded-card border border-line bg-surface p-4">
        <RevenueChart
          label={`Revenue, ${nodeName(dataset, node)}`}
          points={trend(dataset, node)}
          anomalies={anomaliesFor(dataset, node)}
          selected={period}
          onSelect={onSelectPeriod}
        />
      </div>
      <TopMovers
        dataset={dataset}
        node={node}
        period={period}
        mode={mode}
        hrefFor={hrefFor}
      />
    </div>
  );
}
