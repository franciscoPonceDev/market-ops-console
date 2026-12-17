import { userEvent } from "storybook/test";
import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { CompareRadar } from "./compare-radar";

const dataset = DatasetSchema.parse(data);
const { latestPeriod } = dataset.meta;

const meta = preview.meta({
  title: "Charts/Compare radar",
  component: CompareRadar,
  args: {
    dataset,
    node: {},
    period: latestPeriod,
    compare: { level: "market", ids: ["de", "gb"] },
    hrefFor: ({ marketId, regionId }) => `?market=${marketId ?? regionId}`,
    onCompare: () => {},
  },
});

export const Markets = meta.story({});

export const Regions = meta.story({
  args: { compare: { level: "region", ids: ["na", "eu", "apac", "latam"] } },
});

export const FiveMarkets = meta.story({
  args: { compare: { level: "market", ids: ["de", "gb", "fr", "it", "es"] } },
});

/** Share is only known at the latest month. */
export const ShareLeftOut = meta.story({ args: { period: "2026-03" } });

export const TableOpen = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "View comparison as table" }),
    );
  },
});

export const Dark = meta.story({
  args: { compare: { level: "market", ids: ["de", "gb", "fr", "it", "es"] } },
  globals: { theme: "dark" },
});
