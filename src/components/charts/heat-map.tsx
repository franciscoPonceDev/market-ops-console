"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { RadioRow } from "@/components/ui/radio-row";
import { TableDisclosure } from "@/components/ui/table-disclosure";
import { KPI_LABELS } from "@/lib/kpi-scale";
import { Latest } from "@/lib/latest-params";
import type { Dataset } from "@/lib/schemas/dataset";
import { HEAT_METRICS, type HeatMetric } from "@/lib/search-params";
import type { Node } from "@/lib/selectors";
import { statusApplies } from "@/lib/status";
import { HeatMapGrid, type HeatCellRef } from "./heat-map-grid";
import { heatMapModel, markFor } from "./heat-map-model";
import { HeatMapTable } from "./heat-map-table";
import { MapLegend, StatusKey } from "./map-legend";

const OPTIONS = HEAT_METRICS.map((value) => ({
  value,
  label: KPI_LABELS[value],
}));

/** Every market in view over every month, coloured by the chosen change. */
export function HeatMap({
  dataset,
  node,
  period,
  metric,
  hrefAt,
  onSelectMetric,
}: {
  dataset: Dataset;
  node: Node;
  period: string;
  metric: HeatMetric;
  hrefAt: (marketId: string, period: string) => string;
  onSelectMetric: (metric: HeatMetric) => void;
}) {
  const { regionId, productId } = node;
  // The month isn't an input, so choosing another leaves the cells alone.
  const model = useMemo(
    () => heatMapModel(dataset, { node: { regionId, productId }, metric }),
    [dataset, regionId, productId, metric],
  );
  const showStatus = statusApplies(dataset, { period, productId });
  const [active, setActive] = useState<HeatCellRef | null>(null);
  const caption = active
    ? model.rows
        .find((row) => row.id === active.marketId)
        ?.cells.find((cell) => cell.period === active.period)?.caption
    : undefined;
  const cells = model.rows.flatMap((row) => row.cells);
  const label = `${KPI_LABELS[metric]} by market and month`;
  return (
    <Card title="Heat map" titleId="heat-map" level={3}>
      <div className="flex flex-col gap-2 px-(--card-inset) py-3">
        <Latest param="heat" value={metric}>
          {(latest) => (
            <RadioRow
              legend="Change shown"
              legendVisible
              wrap
              name="heat-metric"
              options={OPTIONS}
              value={latest}
              onChange={onSelectMetric}
            />
          )}
        </Latest>
        <HeatMapGrid
          model={model}
          period={period}
          label={label}
          showStatus={showStatus}
          hrefAt={hrefAt}
          onActive={setActive}
        />
        <MapLegend
          scale={model.scale}
          label="Heat map key"
          marks={markFor}
          noData={cells.some((cell) => cell.value === null)}
          anomaly={cells.some((cell) => cell.anomaly)}
        />
        {showStatus ? <StatusKey label="Heat map status key" /> : null}
        {metric === "attainment" ? (
          <p className="text-small text-muted">
            A forecast can fall along with revenue, so a dip may not show here.
          </p>
        ) : null}
        <p data-testid="heat-caption" className="min-h-10 text-small text-ink">
          {caption ??
            "Point at a cell, or use the arrow keys, to see its figures."}
        </p>
        <TableDisclosure label="View heat map as table">
          {(tableId) => (
            <HeatMapTable
              id={tableId}
              label={`${KPI_LABELS[metric]} by month and market`}
              model={model}
              period={period}
            />
          )}
        </TableDisclosure>
      </div>
    </Card>
  );
}
