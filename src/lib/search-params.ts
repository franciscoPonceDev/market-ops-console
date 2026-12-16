import {
  createSerializer,
  parseAsArrayOf,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs";
import { METRICS } from "@/lib/selectors";

export const MODES = ["executive", "analyst"] as const;
export type Mode = (typeof MODES)[number];

/** The heat map has no revenue: it colours changes. */
export const HEAT_METRICS = ["mom", "yoy", "attainment"] as const;
export type HeatMetric = (typeof HEAT_METRICS)[number];

// Selection and period are checked against the dataset in resolveView, so they stay plain nullable strings here.
export const searchParams = {
  region: parseAsString.withOptions({ history: "push" }),
  market: parseAsString.withOptions({ history: "push" }),
  product: parseAsString.withOptions({ history: "push" }),
  period: parseAsString.withOptions({ history: "push" }),
  compare: parseAsArrayOf(parseAsString).withOptions({ history: "replace" }),
  mode: parseAsStringLiteral(MODES)
    .withDefault("executive")
    .withOptions({ history: "replace" }),
  kpi: parseAsStringLiteral(METRICS)
    .withDefault("revenue")
    .withOptions({ history: "replace" }),
  heat: parseAsStringLiteral(HEAT_METRICS)
    .withDefault("mom")
    .withOptions({ history: "replace" }),
};

/** Writes params as a query string, onto an existing one if given. */
export const serializeParams = createSerializer(searchParams);
