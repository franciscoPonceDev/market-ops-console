import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { selectionHref } from "@/lib/selection";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { TopMovers } from "./top-movers";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;

const meta = preview.meta({
  title: "Dashboard/Top movers",
  component: TopMovers,
  args: {
    dataset,
    node: {},
    period: "2026-03",
    mode: "executive",
    hrefFor: (node) => selectionHref({ ...node, period: "2026-03" }),
  },
});

export const Executive = meta.story({});

export const Analyst = meta.story({ args: { mode: "analyst" } });

// May 2026 has no market falling month on month, so the fallers side is empty.
export const NoFallers = meta.story({
  args: {
    period: latestPeriod,
    hrefFor: (node) => selectionHref({ ...node, period: latestPeriod }),
  },
});
