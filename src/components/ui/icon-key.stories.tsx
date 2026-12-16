import { Bell, Siren } from "lucide-react";
import preview from "../../../.storybook/preview";
import { IconKey } from "./icon-key";

const meta = preview.meta({
  title: "UI/Icon key",
  component: IconKey,
  args: {
    label: "Alert key",
    items: [
      { label: "Critical alert", Icon: Siren, colour: "text-off-track-mark" },
      { label: "Warning alert", Icon: Bell, colour: "text-at-risk-mark" },
    ],
  },
});

export const Default = meta.story({});

export const Single = meta.story({
  args: {
    items: [
      { label: "Warning alert", Icon: Bell, colour: "text-at-risk-mark" },
    ],
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });
