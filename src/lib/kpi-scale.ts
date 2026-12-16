import {
  formatChange,
  formatPercent,
  revenueFormatFor,
  revenueRoundingFor,
  roundPoints,
} from "@/lib/format";
import type { Metric } from "@/lib/selectors";

export const KPI_LABELS: Record<Metric, string> = {
  revenue: "Revenue",
  mom: "MoM",
  yoy: "YoY",
  attainment: "Vs forecast",
};

/** How each metric reads in a sentence. */
export const METRIC_PHRASES: Record<Metric, string> = {
  revenue: "revenue",
  mom: "month on month",
  yoy: "year on year",
  attainment: "vs forecast",
};

export type Ramp = "seq" | "div";

/** Position in the colour ramp, from the lightest or most negative (1). */
export type StepIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type Step = { index: StepIndex; label: string };

type ScaleBase = {
  steps: readonly Step[];
  /** The step a value is coloured by; null has none. */
  stepFor: (value: number | null) => StepIndex | null;
  format: (value: number | null) => string;
};

/** The ramp follows from the metric, so the two can't disagree. */
export type KpiScale =
  | (ScaleBase & { metric: "revenue"; ramp: "seq" })
  | (ScaleBase & { metric: Exclude<Metric, "revenue">; ramp: "div" });

const STEP_INDEXES = [1, 2, 3, 4, 5, 6, 7] as const;

/** Fixed edges, in the metric's own units (percent points). */
const EDGES = {
  mom: [-10, -5, -1, 1, 5, 10],
  yoy: [-10, -5, -1, 1, 5, 10],
  attainment: [94, 97, 99, 101, 103, 106],
} as const;

/**
 * A value on an edge belongs to the step above it, so every step is
 * "from its lower edge, up to but not including its upper edge". The
 * highest step has no upper edge. Revenue's top step also includes its
 * maximum, which is where the scale ends.
 */
function stepAt(value: number, edges: readonly number[]): StepIndex {
  const below = edges.filter((edge) => edge <= value).length;
  return STEP_INDEXES[below] ?? 1;
}

function stepsFrom(
  edges: readonly number[],
  edgeText: (edge: number) => string,
): Step[] {
  const first = edges[0];
  const last = edges[edges.length - 1];
  if (first === undefined || last === undefined) return [];
  return [
    { index: 1, label: `Below ${edgeText(first)}` },
    ...edges.slice(1).map((upper, i) => ({
      index: STEP_INDEXES[i + 1] ?? 1,
      label: `${edgeText(edges[i] ?? upper)} to under ${edgeText(upper)}`,
    })),
    {
      index: STEP_INDEXES[edges.length] ?? 1,
      label: `${edgeText(last)} or more`,
    },
  ];
}

/** "−5%", "+5%": a true minus, and a plus so a change reads as one. */
const signedWhole = (edge: number) =>
  `${edge < 0 ? "−" : "+"}${Math.abs(edge)}%`;

function revenueScale(values: (number | null)[]): KpiScale {
  const known = values.filter((value) => value !== null);
  const format = revenueFormatFor(known);
  // Values and edges are rounded as they are shown, or "$1.38M" could get the colour for under $1.38M.
  const round = revenueRoundingFor(known);
  const min = round(Math.min(...known));
  const max = round(Math.max(...known));
  const base = {
    metric: "revenue",
    ramp: "seq",
    format: (value: number | null) => (value === null ? "–" : format(value)),
  } as const;

  if (known.length === 0) {
    return { ...base, steps: [], stepFor: () => null };
  }
  // One step for one shown figure, in the middle of the ramp rather than at an end.
  if (min === max) {
    return {
      ...base,
      steps: [{ index: 3, label: format(min) }],
      stepFor: (value) => (value === null ? null : 3),
    };
  }
  const width = (max - min) / 5;
  const edges = [1, 2, 3, 4].map((i) => round(min + i * width));
  const bounds = [min, ...edges, max];
  return {
    ...base,
    steps: STEP_INDEXES.slice(0, 5).map((index, i) => {
      const lower = format(bounds[i] ?? min);
      const upper = format(bounds[i + 1] ?? max);
      return { index, label: `${lower} to ${i < 4 ? "under " : ""}${upper}` };
    }),
    stepFor: (value) => (value === null ? null : stepAt(round(value), edges)),
  };
}

/** Colour steps for a metric. Revenue spans `values`; the others have fixed edges so a colour means the same in every view. */
export function scaleFor(metric: Metric, values: (number | null)[]): KpiScale {
  if (metric === "revenue") return revenueScale(values);
  const edges = EDGES[metric];
  const attainment = metric === "attainment";
  return {
    metric,
    ramp: "div",
    steps: stepsFrom(edges, attainment ? (e) => `${e}%` : signedWhole),
    // Rounded as it is shown, or 9.97 would read "+10.0%" in the colour for under 10.
    stepFor: (value) =>
      value === null ? null : stepAt(roundPoints(value), edges),
    format: attainment
      ? (value) => (value === null ? "–" : formatPercent(value))
      : formatChange,
  };
}
