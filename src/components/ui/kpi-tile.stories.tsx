import preview from "../../../.storybook/preview";
import { KpiTile } from "./kpi-tile";

const meta = preview.meta({
  title: "UI/KPI tile",
  component: KpiTile,
  // Tiles live in a strip: the container sizes the figure, and the strip draws the border.
  decorators: [
    (Story) => (
      <div className="@container w-72 overflow-hidden rounded-card border border-line">
        <Story />
      </div>
    ),
  ],
});

export const Germany = meta.story({
  args: {
    label: "Germany revenue",
    value: "$1.68M",
    change: "−9.7%",
    status: "off_track",
  },
});

export const Spain = meta.story({
  args: {
    label: "Spain revenue",
    value: "$0.76M",
    change: "−4.6%",
    status: "off_track",
  },
});

export const LabelAndValue = meta.story({
  args: { label: "Markets tracked", value: "13" },
});

export const Dark = meta.story({
  args: {
    label: "Germany revenue",
    value: "$1.68M",
    change: "−9.7%",
    status: "off_track",
  },
  globals: { theme: "dark" },
});
