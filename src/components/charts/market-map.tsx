"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { RadioRow } from "@/components/ui/radio-row";
import { KPI_LABELS } from "@/lib/kpi-scale";
import { TableDisclosure } from "@/components/ui/table-disclosure";
import { formatPeriod } from "@/lib/format";
import { statusApplies } from "@/lib/status";
import { MapLegend, StatusKey } from "./map-legend";
import { mapModel } from "./map-model";
import { MarketMapTable } from "./market-map-table";
import type { Dataset } from "@/lib/schemas/dataset";
import { METRICS, type Metric, type Node } from "@/lib/selectors";

const OPTIONS = METRICS.map((value) => ({
  value,
  label: KPI_LABELS[value],
}));

/** The markets in view, coloured by the chosen KPI. */
export function MarketMap({
  dataset,
  node,
  period,
  kpi,
  hrefFor,
  onSelectKpi,
}: {
  dataset: Dataset;
  node: Node;
  period: string;
  kpi: Metric;
  hrefFor: (node: Node) => string;
  onSelectKpi: (kpi: Metric) => void;
}) {
  const { regionId, productId } = node;
  // Hovering changes other state, not this: the scale spans every market and month.
  const model = useMemo(
    () => mapModel(dataset, { node: { regionId, productId }, period, kpi }),
    [dataset, regionId, productId, period, kpi],
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = model.rows.find((row) => row.id === activeId);
  const showStatus = statusApplies(dataset, { period, productId });
  return (
    <Card title="Markets map" titleId="market-map" level={3}>
      <div className="flex flex-col gap-2 p-3">
        <RadioRow
          legend="Colour by"
          legendVisible
          wrap
          name="map-kpi"
          options={OPTIONS}
          value={kpi}
          onChange={onSelectKpi}
        />
        <MapLegend
          scale={model.scale}
          noData={model.rows.some((row) => row.value === null)}
        />
        {showStatus ? <StatusKey /> : null}
        <p data-testid="map-caption" className="min-h-10 text-small text-ink">
          {active
            ? `${active.name}.`
            : "Point at a market, or use the arrow keys, to see its figures."}
        </p>
        <TableDisclosure label="View map as table">
          {(tableId) => (
            <MarketMapTable
              id={tableId}
              label={`${KPI_LABELS[kpi]} by market, ${formatPeriod(period)}`}
              kpiLabel={KPI_LABELS[kpi]}
              rows={model.rows}
              regionNames={Object.fromEntries(
                dataset.regions.map((region) => [region.id, region.name]),
              )}
              productId={productId}
              showStatus={showStatus}
              hrefFor={hrefFor}
            />
          )}
        </TableDisclosure>
      </div>
    </Card>
  );
}
