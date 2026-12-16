import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { MarketsOverview } from "./markets-overview";

const meta = preview.meta({
  title: "Markets/Markets overview",
  component: MarketsOverview,
  args: {
    regions: data.regions,
    markets: data.markets,
    period: data.meta.latestPeriod,
  },
});

export const Default = meta.story({});

export const Dark = meta.story({ globals: { theme: "dark" } });
