import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { selectionHref } from "@/lib/selection";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { TopRisks } from "./top-risks";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;

const meta = preview.meta({
  title: "Dashboard/Top risks",
  component: TopRisks,
  args: {
    dataset,
    node: {},
    period: latestPeriod,
    hrefFor: (node) => selectionHref({ ...node, period: latestPeriod }),
  },
});

export const ByStatus = meta.story({});

export const ByFigures = meta.story({ args: { period: "2026-03" } });

export const NothingFlagged = meta.story({
  args: { node: { marketId: "us" } },
});
