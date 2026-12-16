import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { HeatMapTable } from "./heat-map-table";
import { heatMapModel } from "./heat-map-model";

const dataset = DatasetSchema.parse(data);
const { latestPeriod, periods } = dataset.meta;

const meta = preview.meta({
  title: "Charts/Heat map table",
  component: HeatMapTable,
  args: {
    id: "heat-map-table",
    label: "Month-on-month revenue by month and market",
    model: heatMapModel(dataset, { node: {}, metric: "mom" }),
    period: latestPeriod,
  },
});

export const Portfolio = meta.story({});

/** The first month has nothing to compare with, so its cells are empty. */
export const NoData = meta.story({
  args: { period: periods[0] ?? latestPeriod },
});

export const Dark = meta.story({ globals: { theme: "dark" } });
