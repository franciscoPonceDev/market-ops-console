import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { RegionCard } from "./region-card";

const { markets } = DatasetSchema.parse(data);

const meta = preview.meta({
  title: "Markets/Region card",
  component: RegionCard,
});

const europe = markets
  .filter((market) => market.regionId === "eu")
  .map((market) => ({
    id: market.id,
    name: market.name,
    href: `?market=${market.id}&period=2026-05`,
    revenue: market.kpis.revenue,
    growthPct: market.kpis.growthPct,
    status: market.kpis.status,
  }));

export const Europe = meta.story({
  args: {
    region: { id: "eu", name: "Europe" },
    href: "?region=eu&period=2026-05",
    markets: europe,
    showStatus: true,
  },
});

export const WithoutStatus = meta.story({
  args: { ...Europe.input.args, showStatus: false },
});
