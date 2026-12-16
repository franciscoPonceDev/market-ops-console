import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { MarketsOverview } from "./markets-overview";

const dataset = DatasetSchema.parse(data);

const meta = preview.meta({
  title: "Markets/Markets overview",
  component: MarketsOverview,
  args: {
    regions: dataset.regions,
    markets: dataset.markets,
    period: dataset.meta.latestPeriod,
  },
});

export const Default = meta.story({});

export const Dark = meta.story({ globals: { theme: "dark" } });
