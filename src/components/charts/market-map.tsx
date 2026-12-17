"use client";

import dynamic from "next/dynamic";
import { createContext, useContext, useMemo, useState } from "react";
import { AlertKey } from "@/components/alerts/alert-flag";
import type { AlertFlags } from "@/lib/alerts";
import { Card } from "@/components/ui/card";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { RadioRow } from "@/components/ui/radio-row";
import { KPI_LABELS } from "@/lib/kpi-scale";
import { TableDisclosure } from "@/components/ui/table-disclosure";
import { WhenNear } from "@/components/ui/when-near";
import { Latest } from "@/lib/latest-params";
import { formatPeriod } from "@/lib/format";
import { MapPanelsPlaceholder } from "./map-panels-placeholder";
import { MapLegend, StatusKey } from "./map-legend";
import { mapModel } from "./map-model";
import { MarketMapTable } from "./market-map-table";
import type { Dataset } from "@/lib/schemas/dataset";
import { METRICS, type Metric, type Node } from "@/lib/selectors";

// The shapes need d3 and the atlas, so they load apart from the figures, which are already here.
const MarketMapPanels = dynamic(() => import("./market-map-panels"), {
  loading: PanelsLoading,
});

/** Whether Europe is drawn beside the world. next/dynamic gives its loading component no props of ours. */
const InsetContext = createContext(false);

function PanelsLoading({ error }: { error?: Error | null }) {
  return (
    <MapPanelsPlaceholder inset={useContext(InsetContext)} error={error} />
  );
}

/** The region drawn enlarged beside the world. */
const INSET_REGION_ID = "eu";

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
  flags,
}: {
  dataset: Dataset;
  node: Node;
  period: string;
  kpi: Metric;
  hrefFor: (node: Node) => string;
  onSelectKpi: (kpi: Metric) => void;
  flags?: AlertFlags;
}) {
  const { regionId, productId } = node;
  // Hovering changes other state, not this: the scale spans every market and month.
  const model = useMemo(
    () =>
      mapModel(dataset, {
        node: { regionId, productId },
        period,
        kpi,
        flags,
      }),
    [dataset, regionId, productId, period, kpi, flags],
  );
  // A region view has the region itself; the portfolio sets Europe beside the world.
  const insetRegion = regionId
    ? undefined
    : dataset.regions.find((region) => region.id === INSET_REGION_ID);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = model.rows.find((row) => row.id === activeId);
  const inset = insetRegion !== undefined;
  return (
    <Card title="Markets map" titleId="market-map" level={3}>
      <div className="flex flex-col gap-2 px-(--card-inset) py-3">
        <Latest param="kpi" value={kpi}>
          {(latest) => (
            <RadioRow
              legend="Colour by"
              legendVisible
              wrap
              name="map-kpi"
              options={OPTIONS}
              value={latest}
              onChange={onSelectKpi}
            />
          )}
        </Latest>
        {/* Around the drawing only, so a failed download leaves the controls, legend and table working. */}
        <ErrorBoundary variant="inline" message="Couldn't show the map.">
          <WhenNear placeholder={<MapPanelsPlaceholder inset={inset} />}>
            <InsetContext value={inset}>
              <MarketMapPanels
                model={model}
                insetRegion={insetRegion}
                productId={productId}
                hrefFor={hrefFor}
                activeId={activeId}
                onActive={setActiveId}
              />
            </InsetContext>
          </WhenNear>
        </ErrorBoundary>
        <MapLegend
          scale={model.scale}
          noData={model.rows.some((row) => row.value === null)}
        />
        {model.showStatus ? <StatusKey /> : null}
        <AlertKey
          shown={new Set(model.rows.flatMap(({ alert }) => alert ?? []))}
        />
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
              showStatus={model.showStatus}
              hrefFor={hrefFor}
            />
          )}
        </TableDisclosure>
      </div>
    </Card>
  );
}
