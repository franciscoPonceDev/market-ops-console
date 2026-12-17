import preview from "../../../.storybook/preview";
import { SaveMessage } from "./save-message";

const meta = preview.meta({
  title: "Alerts/SaveMessage",
  component: SaveMessage,
  args: { onDismiss: () => {} },
});

export const Saved = meta.story({ args: { status: "success" } });
export const Failed = meta.story({ args: { status: "error" } });
