import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { anomaliesFor } from "@/lib/anomalies";
import { revenueFormatFor } from "@/lib/format";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { trend } from "@/lib/selectors";
import { RevenueTable } from "./revenue-chart-table";
import { userEvent } from "storybook/test";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;
const germany = { marketId: "de" };
const portfolioPoints = trend(dataset, {});

const meta = preview.meta({
  title: "Charts/Revenue table",
  component: RevenueTable,
  args: {
    label: "Revenue, Portfolio",
    points: portfolioPoints,
    anomalies: anomaliesFor(dataset, {}),
    selected: latestPeriod,
    format: revenueFormatFor(
      portfolioPoints.flatMap((p) => [p.actual, p.forecast, p.priorYear]),
    ),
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
    points: trend(dataset, germany),
    anomalies: anomaliesFor(dataset, germany),
    selected: "2026-03",
    format: revenueFormatFor(
      trend(dataset, germany).flatMap((p) => [
        p.actual,
        p.forecast,
        p.priorYear,
      ]),
    ),
  },
});

/** No months at all: the table keeps its headings. */
export const NoPoints = meta.story({
  args: { points: [], anomalies: [], format: revenueFormatFor([]) },
});

export const Dark = meta.story({ globals: { theme: "dark" } });
