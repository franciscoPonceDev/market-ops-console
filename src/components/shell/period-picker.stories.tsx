import { useState } from "react";
import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { PeriodPicker } from "./period-picker";

function PeriodPickerDemo() {
  const [period, setPeriod] = useState(data.meta.latestPeriod);
  return (
    <PeriodPicker
      periods={data.meta.periods}
      value={period}
      onChange={setPeriod}
    />
  );
}

const meta = preview.meta({
  title: "Shell/Period picker",
  component: PeriodPicker,
  args: { periods: data.meta.periods, value: data.meta.latestPeriod },
});

export const Enabled = meta.story({
  render: () => <PeriodPickerDemo />,
});

export const Disabled = meta.story({
  args: { disabled: true },
});
