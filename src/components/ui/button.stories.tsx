import preview from "../../../.storybook/preview";
import { Button } from "./button";

const meta = preview.meta({
  title: "UI/Button",
  component: Button,
  args: { children: "Open market" },
});

export const Primary = meta.story({ args: { variant: "primary" } });

export const Secondary = meta.story({ args: { variant: "secondary" } });

export const Ghost = meta.story({ args: { variant: "ghost" } });

export const Quiet = meta.story({ args: { variant: "quiet" } });

export const Disabled = meta.story({
  args: { variant: "primary", disabled: true },
});
