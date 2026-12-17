import { formatPeriod } from "@/lib/format";

export type RevenuePoint = {
  period: string;
  actual: number;
  forecast: number;
  priorYear: number;
};

/** The three series, told apart by dash pattern as well as colour. */
export const SERIES = [
  {
    key: "actual",
    name: "Actual",
    style: "solid",
    dash: "0",
    colour: "text-accent",
  },
  {
    key: "forecast",
    name: "Forecast",
    style: "dashed",
    dash: "6 4",
    colour: "text-ink",
  },
  {
    key: "priorYear",
    name: "Prior year",
    style: "dotted",
    dash: "2 3",
    colour: "text-muted",
  },
] as const;

/** The size before the chart is measured; the style then fills the card. */
export const REVENUE_CHART_SIZE = { width: 640, height: 240 };

export type FormatAmount = (amount: number) => string;

/** A month's figures in words. */
export function describeMonth(
  point: RevenuePoint,
  format: FormatAmount,
): string {
  return `${formatPeriod(point.period)}: actual ${format(point.actual)}, forecast ${format(point.forecast)}, prior year ${format(point.priorYear)}.`;
}
