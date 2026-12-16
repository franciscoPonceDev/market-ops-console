import preview from "../../../.storybook/preview";
import { Badge } from "./badge";

const meta = preview.meta({
  title: "UI/Badge",
  component: Badge,
  args: { children: "Label" },
});

export const Neutral = meta.story({
  args: { tone: "neutral", children: "Neutral" },
});

export const Accent = meta.story({ args: { tone: "accent", children: "New" } });

export const AtRisk = meta.story({
  args: { tone: "at-risk", children: "At risk" },
});

export const OffTrack = meta.story({
  args: { tone: "off-track", children: "Off track" },
});
