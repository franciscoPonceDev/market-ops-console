import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { CompareRadarTable } from "./compare-radar-table";
import { radarModel } from "./radar-model";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;

const meta = preview.meta({
  title: "Charts/Compare radar table",
  component: CompareRadarTable,
  args: {
    id: "compare-radar-table",
    label: "Comparison of markets",
    nameHeading: "Market",
    model: radarModel(dataset, {
      level: "market",
      ids: ["de", "gb"],
      period: latestPeriod,
    }),
    hrefFor: ({ marketId, regionId }) => `?market=${marketId ?? regionId}`,
  },
});

export const Markets = meta.story({});

export const SingleSeries = meta.story({
  args: {
    model: radarModel(dataset, {
      level: "market",
      ids: ["de"],
      period: latestPeriod,
    }),
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });
