import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { mapModel } from "./map-model";
import { MarketMapTable } from "./market-map-table";

const dataset = DatasetSchema.parse(data);
const { latestPeriod, periods } = dataset.meta;
const regionNames = Object.fromEntries(
  dataset.regions.map((region) => [region.id, region.name]),
);

const portfolio = mapModel(dataset, {
  node: {},
  period: latestPeriod,
  kpi: "revenue",
});
const oneProduct = mapModel(dataset, {
  node: { productId: "veltrix" },
  period: latestPeriod,
  kpi: "revenue",
});
const firstMonth = mapModel(dataset, {
  node: {},
  period: periods[0] ?? latestPeriod,
  kpi: "mom",
});

const meta = preview.meta({
  title: "Charts/Market map table",
  component: MarketMapTable,
  args: {
    id: "market-map-table",
    label: "Revenue by market, latest month",
    kpiLabel: "Revenue",
    rows: portfolio.rows,
    regionNames,
    productId: undefined,
    showStatus: portfolio.showStatus,
    hrefFor: ({ marketId }) => `?market=${marketId ?? ""}`,
  },
});

export const Portfolio = meta.story({});

/** One product has no status, so the status column is left out. */
export const OneProduct = meta.story({
  args: {
    rows: oneProduct.rows,
    productId: "veltrix",
    showStatus: oneProduct.showStatus,
  },
});

/** The first month has nothing to compare with. */
export const NoData = meta.story({
  args: {
    label: "Month-on-month by market, first month",
    rows: firstMonth.rows,
    kpiLabel: "Month-on-month",
    showStatus: firstMonth.showStatus,
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });
