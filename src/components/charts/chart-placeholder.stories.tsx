import preview from "../../../.storybook/preview";
import { ChartPlaceholder } from "./chart-placeholder";
import { radarHeight } from "./radar-sizes";
import { REVENUE_CHART_SIZE } from "./revenue-series";

/** Shown in place of a chart's drawing while its code loads. */
const meta = preview.meta({
  title: "Charts/Chart loading",
  component: ChartPlaceholder,
});

export const Revenue = meta.story({
  args: { style: { height: REVENUE_CHART_SIZE.height } },
});

export const Radar = meta.story({
  args: { className: radarHeight(false) },
});

export const Dark = meta.story({
  args: { style: { height: REVENUE_CHART_SIZE.height } },
  globals: { theme: "dark" },
});
