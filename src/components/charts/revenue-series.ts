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
