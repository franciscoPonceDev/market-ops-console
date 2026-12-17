import { KPI_LABELS } from "@/lib/kpi-scale";
import { formatChange, formatPercent, revenueFormatFor } from "@/lib/format";
import type { CompareLevel } from "@/lib/resolve-view";
import type { Dataset } from "@/lib/schemas/dataset";
import { radarSeries, type Node } from "@/lib/selectors";
import { statusApplies, type Status } from "@/lib/status";

const AXES = [
  { key: "revenue", label: KPI_LABELS.revenue },
  { key: "yoy", label: KPI_LABELS.yoy },
  { key: "attainment", label: KPI_LABELS.attainment },
  { key: "share", label: "Share" },
] as const;

export type RadarAxis = (typeof AXES)[number];
export type AxisKey = RadarAxis["key"];

export type RadarValue = { raw: number; score: number; text: string };

export type RadarRow = {
  id: string;
  name: string;
  /** What the name links to, keeping the product. */
  node: Node;
  /** Null where a status means nothing: a region, another month, or one product. */
  status: Status | null;
  /** Only the axes in the model. */
  values: Partial<Record<AxisKey, RadarValue>>;
};

export type RadarModel = {
  axes: RadarAxis[];
  /** Axes some compared series has no figure for. */
  omitted: string[];
  series: RadarRow[];
  showStatus: boolean;
  /** How many regions or markets the 0 to 100 scores are measured across. */
  peerCount: number;
};

/** The compared regions or markets, with a figure and a score per axis. */
export function radarModel(
  dataset: Dataset,
  {
    level,
    ids,
    productId,
    period,
  }: {
    level: CompareLevel;
    ids: string[];
    productId?: string;
    period: string;
  },
): RadarModel {
  const data = radarSeries(dataset, { level, ids, productId, period });
  const axes = AXES.filter(({ key }) =>
    data.every((s) => s.values[key].raw !== null),
  );
  const formatRevenue = revenueFormatFor(
    data.flatMap((s) => s.values.revenue.raw ?? []),
  );
  const format: Record<AxisKey, (value: number) => string> = {
    revenue: formatRevenue,
    yoy: (value) => formatChange(value),
    attainment: (value) => formatPercent(value),
    share: (value) => formatPercent(value),
  };
  const showStatus =
    level === "market" && statusApplies(dataset, { period, productId });
  const peers = level === "market" ? dataset.markets : dataset.regions;

  return {
    axes,
    omitted: AXES.filter((axis) => !axes.includes(axis)).map((a) => a.label),
    showStatus,
    peerCount: peers.length,
    series: data.map(({ id, values }) => {
      const market = dataset.markets.find((m) => m.id === id);
      return {
        id,
        name: peers.find((p) => p.id === id)?.name ?? id,
        node:
          level === "market"
            ? { marketId: id, productId }
            : { regionId: id, productId },
        status: showStatus && market ? market.kpis.status : null,
        values: Object.fromEntries(
          axes.flatMap(({ key }) => {
            const { raw, scaled } = values[key];
            return raw === null || scaled === null
              ? []
              : [
                  [
                    key,
                    { raw, score: Math.round(scaled), text: format[key](raw) },
                  ],
                ];
          }),
        ),
      };
    }),
  };
}
