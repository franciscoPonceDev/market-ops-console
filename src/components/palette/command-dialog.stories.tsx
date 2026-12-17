import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { expect, screen, userEvent } from "storybook/test";
import { CommandDialog } from "./command-dialog";

const meta = preview.meta({
  title: "Palette/Command dialog",
  component: CommandDialog,
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    dataset: DatasetSchema.parse(data),
    busy: false,
    onOpenChange: () => {},
    onChoose: () => {},
    onClosed: () => {},
  },
});

// The dialog is portalled out of the story's canvas, so it's found on the screen.
const type = async (text: string) =>
  userEvent.type(await screen.findByRole("combobox"), text);

export const Default = meta.story({});

export const NoMatches = meta.story({
  play: async () => {
    await type("why is it down");
    await expect(screen.getByRole("status")).toHaveTextContent(
      "No places match. Press Enter to ask the assistant.",
    );
  },
});

export const AnswerInProgress = meta.story({
  args: { busy: true },
  play: async () => {
    await type("germany");
    await expect(screen.getByRole("status")).toHaveTextContent(
      "still answering",
    );
  },
});
