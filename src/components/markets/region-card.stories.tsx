import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { RegionCard } from "./region-card";

const meta = preview.meta({
  title: "Markets/Region card",
  component: RegionCard,
});

export const Europe = meta.story({
  args: {
    region: { id: "eu", name: "Europe" },
    markets: data.markets.filter((market) => market.regionId === "eu"),
  },
});
