import preview from "../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { HomeView } from "./home-view";

const meta = preview.meta({
  title: "App/Home",
  component: HomeView,
  parameters: { layout: "fullscreen" },
  args: { dataset: DatasetSchema.parse(data) },
});

export const Default = meta.story({});
