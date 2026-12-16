import { severityLabel } from "@/components/alerts/alert-flag";
import type { AlertFlags } from "@/lib/alerts";
import type { Severity } from "@/lib/schemas/alerts";
import { presentationFor } from "@/components/ui/status-pill";
import {
  METRIC_PHRASES,
  scaleFor,
  type KpiScale,
  type StepIndex,
} from "@/lib/kpi-scale";
import type { Dataset } from "@/lib/schemas/dataset";
import {
  heatMapMatrix,
  marketsFor,
  type Metric,
  type Node,
} from "@/lib/selectors";
import { statusApplies, type Status } from "@/lib/status";

export type MapRow = {
  id: string;
  market: string;
  iso3: string;
  regionId: string;
  value: number | null;
  step: StepIndex | null;
  /** The figure as shown, or a dash. */
  text: string;
  /** Null where a status means nothing: another month, or one product. */
  status: Status | null;
  /** Set when the market breaches an alert rule. */
  alert?: Severity;
  /** The link name; it contains `text`. */
  name: string;
};

export type MapModel = {
  scale: KpiScale;
  rows: MapRow[];
  /** Whether a status means anything in this view. */
  showStatus: boolean;
};

/** What the map shows: one value per market in view, coloured on a scale that spans every market and month of the product. */
export function mapModel(
  dataset: Dataset,
  {
    node,
    period,
    kpi,
    flags,
  }: {
    node: Node;
    period: string;
    kpi: Metric;
    flags?: AlertFlags;
  },
): MapModel {
  const { periods, rows: matrix } = heatMapMatrix(dataset, {
    metric: kpi,
    productId: node.productId,
  });
  const scale = scaleFor(
    kpi,
    matrix.flatMap((row) => row.values),
  );
  const at = periods.indexOf(period);
  const inView = new Set(marketsFor(dataset, node).map((m) => m.id));
  const showStatus = statusApplies(dataset, {
    period,
    productId: node.productId,
  });
  return {
    scale,
    showStatus,
    rows: matrix
      .filter(({ market }) => inView.has(market.id))
      .map(({ market, values }) => {
        const value = values[at] ?? null;
        const status = showStatus ? market.kpis.status : null;
        const text = scale.format(value);
        // "Germany: revenue $1.68M, off track"
        const figure = value === null ? ", no data" : ` ${text}`;
        const state = status
          ? `, ${presentationFor(status).label.toLowerCase()}`
          : "";
        const alert = flags?.[market.id];
        const flagged = alert ? `, ${severityLabel(alert).toLowerCase()}` : "";
        return {
          id: market.id,
          market: market.name,
          iso3: market.iso3,
          regionId: market.regionId,
          value,
          step: scale.stepFor(value),
          text,
          status,
          alert,
          name: `${market.name}: ${METRIC_PHRASES[kpi]}${figure}${state}${flagged}`,
        };
      }),
  };
}
