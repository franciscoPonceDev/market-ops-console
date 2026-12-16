import { anomaliesFor } from "@/lib/anomalies";
import { formatPeriod } from "@/lib/format";
import {
  METRIC_PHRASES,
  scaleFor,
  type KpiScale,
  type StepIndex,
} from "@/lib/kpi-scale";
import type { Dataset } from "@/lib/schemas/dataset";
import type { HeatMetric } from "@/lib/search-params";
import { heatMapMatrix, marketsFor, type Node } from "@/lib/selectors";
import type { Status } from "@/lib/status";

export type HeatCell = {
  period: string;
  value: number | null;
  step: StepIndex | null;
  /** The figure as shown, or a dash. */
  text: string;
  /** What the cell shows in place of the figure; it follows the step. */
  mark: string;
  anomaly: boolean;
  /** The dataset's anomaly note, as written. */
  note: string | null;
  /** The link name: short. */
  name: string;
  /** The full sentence, for the caption. */
  caption: string;
};

export type HeatRow = {
  id: string;
  market: string;
  status: Status;
  cells: HeatCell[];
};

export type HeatMapModel = {
  scale: KpiScale;
  periods: string[];
  rows: HeatRow[];
};

const MARKS = ["−−−", "−−", "−", "", "+", "++", "+++"] as const;

export const markFor = (step: StepIndex) => MARKS[step - 1] ?? "";

/** What the heat map shows: every market in view over every month. The selected month isn't an input, so changing it leaves the cells alone. */
export function heatMapModel(
  dataset: Dataset,
  { node, metric }: { node: Node; metric: HeatMetric },
): HeatMapModel {
  const { periods, rows: matrix } = heatMapMatrix(dataset, {
    metric,
    productId: node.productId,
  });
  const scale = scaleFor(
    metric,
    matrix.flatMap((row) => row.values),
  );
  const inView = new Set(marketsFor(dataset, node).map((m) => m.id));
  return {
    scale,
    periods,
    rows: matrix
      .filter(({ market }) => inView.has(market.id))
      .map(({ market, values }) => {
        // Anomalies carry no market id, so ask once per market.
        const flagged = new Set(
          anomaliesFor(dataset, {
            marketId: market.id,
            productId: node.productId,
          }).map((a) => a.period),
        );
        return {
          id: market.id,
          market: market.name,
          status: market.kpis.status,
          cells: periods.map((period, i): HeatCell => {
            const value = values[i] ?? null;
            const step = scale.stepFor(value);
            const text = scale.format(value);
            const anomaly = flagged.has(period);
            const note = anomaly
              ? (market.kpis.anomalies.find((a) => a.period === period)?.note ??
                null)
              : null;
            const where = `${market.name}, ${formatPeriod(period)}`;
            const phrase = METRIC_PHRASES[metric];
            return {
              period,
              value,
              step,
              text,
              mark: step === null ? "" : markFor(step),
              anomaly,
              note,
              name:
                value === null
                  ? `${where}: no data`
                  : `${where}: ${text}${anomaly ? ", anomaly noted" : ""}`,
              caption:
                value === null
                  ? `${where}: no data for ${phrase}.`
                  : `${where}: ${phrase} ${text}.${note ? ` ${note}` : ""}`,
            };
          }),
        };
      }),
  };
}
