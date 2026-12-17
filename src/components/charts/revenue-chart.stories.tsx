import { userEvent } from "storybook/test";
import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { anomaliesFor } from "@/lib/anomalies";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { trend } from "@/lib/selectors";
import { RevenueChart } from "./revenue-chart";

const dataset = DatasetSchema.parse(data);
const germany = { marketId: "de" };

const MONTH = /^[A-Z][a-z]{2} \d{4}: actual/;

const meta = preview.meta({
  title: "Charts/Revenue",
  component: RevenueChart,
  args: {
    label: "Revenue, Portfolio",
    points: trend(dataset, {}),
    anomalies: anomaliesFor(dataset, {}),
    selected: dataset.meta.latestPeriod,
    onSelect: () => {},
  },
  // The drawing loads on its own, so wait for its month buttons before the axe check.
  play: async ({ canvas }) => {
    await canvas.findAllByRole("button", { name: MONTH }, { timeout: 10_000 });
  },
});

export const Portfolio = meta.story({});

export const GermanyDip = meta.story({
  args: {
    label: "Revenue, Germany",
    points: trend(dataset, germany),
    anomalies: anomaliesFor(dataset, germany),
    selected: "2026-03",
  },
});

export const NoAnomalies = meta.story({ args: { anomalies: [] } });

export const TableOpen = meta.story({
  play: async ({ canvas }) => {
    await canvas.findAllByRole("button", { name: MONTH }, { timeout: 10_000 });
    await userEvent.click(
      canvas.getByRole("button", { name: "View as table" }),
    );
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });
