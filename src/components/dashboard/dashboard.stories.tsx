import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { Dashboard } from "./dashboard";

const dataset = DatasetSchema.parse(data);

const meta = preview.meta({
  title: "Dashboard/Dashboard",
  component: Dashboard,
  args: { dataset },
});

export const Portfolio = meta.story({});

export const Germany = meta.story({
  decorators: [
    (Story) => (
      <NuqsTestingAdapter searchParams="?market=de">
        <Story />
      </NuqsTestingAdapter>
    ),
  ],
});

export const Analyst = meta.story({
  decorators: [
    (Story) => (
      <NuqsTestingAdapter searchParams="?mode=analyst">
        <Story />
      </NuqsTestingAdapter>
    ),
  ],
});
