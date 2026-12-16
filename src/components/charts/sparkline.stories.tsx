import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { trend } from "@/lib/selectors";
import { Sparkline, type SparklineSeries } from "./sparkline";

const dataset = DatasetSchema.parse(data);
const { latestPeriod, periods } = dataset.meta;

const revenueSeries = (marketId?: string): SparklineSeries =>
  trend(dataset, marketId ? { marketId } : {}).map(({ period, actual }) => ({
    period,
    value: actual,
  }));

const meta = preview.meta({
  title: "Charts/Sparkline",
  component: Sparkline,
  args: {
    label: "Revenue, Portfolio",
    series: revenueSeries(),
    selected: latestPeriod,
  },
});

export const Default = meta.story({});

export const DipSelected = meta.story({
  args: {
    label: "Revenue, Germany",
    series: revenueSeries("de"),
    selected: "2026-03",
  },
});

export const FlatSeries = meta.story({
  args: {
    label: "Revenue, flat",
    series: periods.map((period) => ({ period, value: 100 })),
    selected: latestPeriod,
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });
