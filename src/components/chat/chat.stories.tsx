import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { Chat } from "./chat";

const meta = preview.meta({
  title: "Chat/Chat",
  component: Chat,
  parameters: { layout: "padded" },
  args: { dataset: DatasetSchema.parse(data) },
});

// Asking needs the network; the live exchanges are covered by the unit and e2e tests.
export const Empty = meta.story({});
