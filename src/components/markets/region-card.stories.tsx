import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { RegionCard } from "./region-card";

const { markets } = DatasetSchema.parse(data);

const meta = preview.meta({
  title: "Markets/Region card",
  component: RegionCard,
});

export const Europe = meta.story({
  args: {
    region: { id: "eu", name: "Europe" },
    markets: markets.filter((market) => market.regionId === "eu"),
  },
});
