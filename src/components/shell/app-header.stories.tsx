import preview from "../../../.storybook/preview";
import data from "@/data/data.json";
import { DatasetSchema } from "@/lib/schemas/dataset";
import { CommandPalette } from "@/components/palette/command-palette";
import { AppHeader } from "./app-header";
import { ModeToggle } from "./mode-toggle";
import { PeriodPicker } from "./period-picker";

const meta = preview.meta({
  title: "Shell/App header",
  component: AppHeader,
  parameters: { layout: "fullscreen" },
});

// Controls are server-safe here: both are disabled, so no handler is needed.
export const Default = meta.story({
  render: () => (
    <AppHeader search={<CommandPalette dataset={DatasetSchema.parse(data)} />}>
      <ModeToggle value="executive" disabled />
      <PeriodPicker
        periods={data.meta.periods}
        value={data.meta.latestPeriod}
        disabled
      />
    </AppHeader>
  ),
});
