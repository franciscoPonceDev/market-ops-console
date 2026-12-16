import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { ContextChip } from "./context-chip";

const meta = preview.meta({
  title: "Chat/Context chip",
  component: ContextChip,
  args: { dataset: DatasetSchema.parse(data) },
});

export const Portfolio = meta.story({});

export const ProductInAMarket = meta.story({
  decorators: [
    (Story) => (
      <NuqsTestingAdapter searchParams="?market=de&product=veltrix&period=2026-03">
        <Story />
      </NuqsTestingAdapter>
    ),
  ],
});

export const Dark = meta.story({ globals: { theme: "dark" } });
