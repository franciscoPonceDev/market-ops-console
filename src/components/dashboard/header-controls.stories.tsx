import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { HeaderControls } from "./header-controls";

const { meta: datasetMeta } = DatasetSchema.parse(data);

const meta = preview.meta({
  title: "Dashboard/Header controls",
  component: HeaderControls,
  args: {
    periods: datasetMeta.periods,
    latestPeriod: datasetMeta.latestPeriod,
  },
});

export const Default = meta.story({});
