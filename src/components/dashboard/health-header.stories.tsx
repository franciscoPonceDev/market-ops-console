import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { selectionHref } from "@/lib/selection";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { HealthHeader } from "./health-header";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;

const meta = preview.meta({
  title: "Dashboard/Health header",
  component: HealthHeader,
  args: {
    dataset,
    node: {},
    period: latestPeriod,
    mode: "executive",
    hrefFor: (node) => selectionHref({ ...node, period: latestPeriod }),
    onSelectPeriod: () => {},
  },
});

export const Executive = meta.story({});

export const Analyst = meta.story({ args: { mode: "analyst" } });

export const SingleMarket = meta.story({
  args: { node: { marketId: "de" } },
});

export const EarlierMonth = meta.story({
  args: { period: "2026-03" },
});

export const FirstMonth = meta.story({
  args: { period: "2024-06" },
});

export const Dark = meta.story({ globals: { theme: "dark" } });
