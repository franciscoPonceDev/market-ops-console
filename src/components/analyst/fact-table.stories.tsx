import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { selectionHref } from "@/lib/selection";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { FactTable } from "./fact-table";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;

const meta = preview.meta({
  title: "Analyst/Figures table",
  component: FactTable,
  args: {
    dataset,
    node: {},
    period: latestPeriod,
    hrefAt: (marketId, productId, period) =>
      selectionHref({ marketId, productId, period }),
  },
});

export const Portfolio = meta.story({});

export const OneMarket = meta.story({ args: { node: { marketId: "de" } } });
