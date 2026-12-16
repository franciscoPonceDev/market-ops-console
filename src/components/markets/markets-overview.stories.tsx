import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { selectionHref } from "@/lib/selection";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { MarketsOverview } from "./markets-overview";

const dataset = DatasetSchema.parse(data);
const period = dataset.meta.latestPeriod;

const meta = preview.meta({
  title: "Markets/Markets overview",
  component: MarketsOverview,
  args: {
    dataset,
    period,
    node: {},
    hrefFor: (node) => selectionHref({ ...node, period }),
  },
});

export const Default = meta.story({});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const ForProduct = meta.story({
  args: { node: { productId: "veltrix" } },
});
