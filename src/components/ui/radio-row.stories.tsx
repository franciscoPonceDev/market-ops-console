import { useState } from "react";
import preview from "../../../.storybook/preview";
import { RadioRow, type RadioOption } from "./radio-row";

const OPTIONS: RadioOption<string>[] = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "quarter", label: "Quarter" },
];

/** Keeps the row controlled, the way the views use it. */
function ControlledRow({
  legendVisible,
  wrap,
}: {
  legendVisible?: boolean;
  wrap?: boolean;
}) {
  const [value, setValue] = useState("month");
  return (
    <RadioRow
      legend="Period"
      name="period"
      options={OPTIONS}
      value={value}
      onChange={setValue}
      legendVisible={legendVisible}
      wrap={wrap}
    />
  );
}

const meta = preview.meta({
  title: "UI/Radio row",
  component: RadioRow,
});

/** The legend is read aloud but hidden, which is the default. */
export const Default = meta.story({
  render: () => <ControlledRow />,
});

export const LegendVisible = meta.story({
  render: () => <ControlledRow legendVisible />,
});

export const Disabled = meta.story({
  args: {
    legend: "Period",
    name: "period-disabled",
    options: OPTIONS,
    value: "month",
    disabled: true,
  },
});

/** On a narrow card the options wrap onto more lines. */
export const Wrapping = meta.story({
  render: () => (
    <div className="w-40">
      <ControlledRow legendVisible wrap />
    </div>
  ),
});

export const Dark = meta.story({
  render: () => <ControlledRow legendVisible />,
  globals: { theme: "dark" },
});
