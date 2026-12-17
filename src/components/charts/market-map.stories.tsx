import { userEvent } from "storybook/test";
import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { MarketMap } from "./market-map";

const dataset = DatasetSchema.parse(data);
const { latestPeriod, periods } = dataset.meta;

const PANELS = /^(World|Markets)$/;

const meta = preview.meta({
  title: "Charts/Markets map",
  component: MarketMap,
  args: {
    dataset,
    node: {},
    period: latestPeriod,
    kpi: "revenue",
    hrefFor: ({ marketId }) => `?market=${marketId ?? ""}`,
    onSelectKpi: () => {},
  },
  // The map loads on its own, slowly the first time, so wait for it before the axe check.
  play: async ({ canvas }) => {
    await canvas.findByRole("list", { name: PANELS }, { timeout: 10_000 });
  },
});

export const Portfolio = meta.story({});

export const Europe = meta.story({ args: { node: { regionId: "eu" } } });

export const YearOnYear = meta.story({ args: { kpi: "yoy" } });

export const VsForecast = meta.story({ args: { kpi: "attainment" } });

/** One product has no status, so the chips have no icon. */
export const OneProduct = meta.story({
  args: { node: { productId: "veltrix" } },
});

/** The first month has nothing to compare with. */
export const NoData = meta.story({
  args: { kpi: "mom", period: periods[0] ?? latestPeriod },
});

export const TableOpen = meta.story({
  play: async ({ canvas }) => {
    await canvas.findByRole("list", { name: PANELS }, { timeout: 10_000 });
    await userEvent.click(
      canvas.getByRole("button", { name: "View map as table" }),
    );
  },
});

export const Dark = meta.story({
  args: { kpi: "yoy" },
  globals: { theme: "dark" },
});
