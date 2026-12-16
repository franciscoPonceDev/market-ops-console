import preview from "../../../.storybook/preview";
import { StatusPill } from "./status-pill";

const meta = preview.meta({
  title: "UI/Status pill",
  component: StatusPill,
});

export const OnTrack = meta.story({ args: { status: "on_track" } });

export const AtRisk = meta.story({ args: { status: "at_risk" } });

export const OffTrack = meta.story({ args: { status: "off_track" } });

export const Unknown = meta.story({ args: { status: "something_else" } });

export const Dark = meta.story({
  args: { status: "off_track" },
  globals: { theme: "dark" },
});
