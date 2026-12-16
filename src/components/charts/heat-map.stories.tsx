import { userEvent } from "storybook/test";
import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { HeatMap } from "./heat-map";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;

const meta = preview.meta({
  title: "Charts/Heat map",
  component: HeatMap,
  args: {
    dataset,
    node: {},
    period: latestPeriod,
    metric: "mom",
    hrefAt: (marketId, period) => `?market=${marketId}&period=${period}`,
    onSelectMetric: () => {},
  },
});

export const Portfolio = meta.story({});

export const Europe = meta.story({ args: { node: { regionId: "eu" } } });

export const YearOnYear = meta.story({ args: { metric: "yoy" } });

export const VsForecast = meta.story({ args: { metric: "attainment" } });

/** One product has no status icons and no anomalies. */
export const OneProduct = meta.story({
  args: { node: { productId: "veltrix" } },
});

/** The month of the anomaly is selected. */
export const GermanyDip = meta.story({
  args: { period: "2026-03" },
});

export const TableOpen = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "View heat map as table" }),
    );
  },
});

export const Dark = meta.story({
  globals: { theme: "dark" },
});
