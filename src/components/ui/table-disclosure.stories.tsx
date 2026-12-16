import { userEvent } from "storybook/test";
import preview from "../../../.storybook/preview";
import { TableDisclosure } from "./table-disclosure";

const meta = preview.meta({
  title: "UI/Table disclosure",
  component: TableDisclosure,
  args: {
    children: (tableId: string) => (
      <p id={tableId} className="p-3 text-body text-ink">
        The table content appears here.
      </p>
    ),
  },
});

export const Collapsed = meta.story({});

export const Expanded = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "View as table" }),
    );
  },
});

export const Dark = meta.story({
  globals: { theme: "dark" },
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "View as table" }),
    );
  },
});
