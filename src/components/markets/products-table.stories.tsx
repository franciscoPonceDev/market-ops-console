import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { ProductsTable } from "./products-table";

const dataset = DatasetSchema.parse(data);

const meta = preview.meta({
  title: "Markets/Products table",
  component: ProductsTable,
  args: {
    dataset,
    marketId: "de",
    period: dataset.meta.latestPeriod,
    hrefFor: () => "/",
  },
});

export const Default = meta.story({});

export const ProductSelected = meta.story({
  args: { selectedProductId: "veltrix" },
});
