import preview from "../../../.storybook/preview";
import { AiSurface } from "./ai-surface";

const meta = preview.meta({
  title: "UI/AI surface",
  component: AiSurface,
  args: {
    children:
      "Germany is the largest off-track market this period. Revenue fell 9.7% year on year, and the March dip is the main driver.",
  },
});

export const Default = meta.story({});

export const Dark = meta.story({ globals: { theme: "dark" } });
