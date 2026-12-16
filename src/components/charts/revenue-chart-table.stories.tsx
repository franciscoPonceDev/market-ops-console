import { userEvent } from "storybook/test";
import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { anomaliesFor } from "@/lib/anomalies";
import { revenueFormatFor } from "@/lib/format";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { trend } from "@/lib/selectors";
import type { RevenuePoint } from "./revenue-series";
import { RevenueTable } from "./revenue-chart-table";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;
const germany = { marketId: "de" };
const portfolioPoints = trend(dataset, {});
const germanyPoints = trend(dataset, germany);
const formatFor = (points: RevenuePoint[]) =>
  revenueFormatFor(points.flatMap((p) => [p.actual, p.forecast, p.priorYear]));

const meta = preview.meta({
  title: "Charts/Revenue table",
  component: RevenueTable,
  args: {
    label: "Revenue, Portfolio",
    points: portfolioPoints,
    anomalies: anomaliesFor(dataset, {}),
    selected: latestPeriod,
    format: formatFor(portfolioPoints),
    onSelect: () => {},
  },
  // The table sits behind its own disclosure button, so open it first.
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "View as table" }),
    );
  },
});

export const Portfolio = meta.story({});

export const GermanyDip = meta.story({
  args: {
    label: "Revenue, Germany",
    points: germanyPoints,
    anomalies: anomaliesFor(dataset, germany),
    selected: "2026-03",
    format: formatFor(germanyPoints),
  },
});

/** No months at all: the table keeps its headings. */
export const NoPoints = meta.story({
  args: { points: [], anomalies: [], format: formatFor([]) },
});

export const Dark = meta.story({ globals: { theme: "dark" } });
